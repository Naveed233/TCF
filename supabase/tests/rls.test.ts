/**
 * Migration + RLS tests on PGlite (in-process Postgres) with Supabase stubs.
 * Run: npm run test:db
 */
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { before, describe, it } from 'node:test';

const A = '00000000-0000-4000-8000-00000000000a';
const B = '00000000-0000-4000-8000-00000000000b';

let db: PGlite;

type Role = 'anon' | 'authenticated' | 'service_role';

/** Runs fn inside a transaction as the given role and user (auth.uid()). */
async function as<T>(role: Role, uid: string | null, fn: (q: PGlite['query']) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}`);
    if (uid) await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid]);
    return fn(tx.query.bind(tx) as PGlite['query']);
  });
}

async function rejects(p: Promise<unknown>, pattern: RegExp) {
  await assert.rejects(p, (err: Error) => pattern.test(err.message));
}

before(async () => {
  db = new PGlite();
  const dir = join(__dirname);
  await db.exec(readFileSync(join(dir, 'supabase-stubs.sql'), 'utf8'));
  const migrations = join(dir, '..', 'migrations');
  for (const file of readdirSync(migrations).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(migrations, file), 'utf8'));
  }
  await db.query(`insert into auth.users (id, is_anonymous) values ($1, true), ($2, false)`, [A, B]);
});

describe('profiles', () => {
  it('are created for every new auth user', async () => {
    const res = await db.query<{ id: string }>(`select id from public.profiles order by id`);
    assert.deepEqual(res.rows.map((r) => r.id), [A, B]);
  });

  it('are only visible to their owner', async () => {
    const rows = await as('authenticated', A, (q) => q<{ id: string }>(`select id from public.profiles`));
    assert.deepEqual(rows.rows.map((r) => r.id), [A]);
  });

  it('reject a target level outside 4–10', async () => {
    await rejects(
      as('authenticated', A, (q) => q(`update public.profiles set target_nclc = 11 where id = $1`, [A])),
      /check constraint/,
    );
  });
});

describe('attempts', () => {
  it('owner can insert and read; other users and anon see nothing', async () => {
    await as('authenticated', A, (q) =>
      q(`insert into public.attempts (item_id, section, target_nclc, chosen_index, correct, mode)
         values ('ce-1', 'CE', 5, 0, true, 'practice')`),
    );
    const own = await as('authenticated', A, (q) => q(`select * from public.attempts`));
    const other = await as('authenticated', B, (q) => q(`select * from public.attempts`));
    const anon = await as('anon', null, (q) => q(`select * from public.attempts`));
    assert.equal(own.rows.length, 1);
    assert.equal(other.rows.length, 0);
    assert.equal(anon.rows.length, 0);
  });

  it('a user cannot insert a row for someone else', async () => {
    await rejects(
      as('authenticated', B, (q) =>
        q(`insert into public.attempts (user_id, item_id, section, target_nclc, correct, mode)
           values ($1, 'ce-1', 'CE', 5, true, 'practice')`, [A]),
      ),
      /row-level security/,
    );
  });

  it('anon cannot insert', async () => {
    await rejects(
      as('anon', null, (q) =>
        q(`insert into public.attempts (user_id, item_id, section, target_nclc, correct, mode)
           values ($1, 'ce-1', 'CE', 5, true, 'practice')`, [A]),
      ),
      /row-level security/,
    );
  });

  it('a user cannot delete someone else’s rows', async () => {
    const res = await as('authenticated', B, (q) => q(`delete from public.attempts`));
    assert.equal(res.affectedRows, 0);
    const still = await db.query(`select count(*)::int as n from public.attempts`);
    assert.equal((still.rows[0] as { n: number }).n, 1);
  });
});

describe('submissions', () => {
  it('owner can update their own submission; another user cannot', async () => {
    const inserted = await as('authenticated', A, (q) =>
      q<{ id: string }>(`insert into public.submissions (skill, task, prompt_id, body, word_count)
         values ('EE', 1, 'ee-1', 'Bonjour', 1) returning id`),
    );
    const id = inserted.rows[0]!.id;
    const byB = await as('authenticated', B, (q) => q(`update public.submissions set body = 'x' where id = $1`, [id]));
    assert.equal(byB.affectedRows, 0);
    const byA = await as('authenticated', A, (q) => q(`update public.submissions set body = 'Salut' where id = $1`, [id]));
    assert.equal(byA.affectedRows, 1);
  });

  it('rejects an invalid skill', async () => {
    await rejects(
      as('authenticated', A, (q) =>
        q(`insert into public.submissions (skill, task, prompt_id, body, word_count) values ('CE', 1, 'x', 'y', 1)`),
      ),
      /check constraint/,
    );
  });
});

describe('exam sessions and turns', () => {
  it('turns can only be added to your own session and read by you', async () => {
    const s = await as('authenticated', A, (q) =>
      q<{ id: string }>(`insert into public.exam_sessions (task, profile_id) values (2, 'professional') returning id`),
    );
    const sessionId = s.rows[0]!.id;
    await as('authenticated', A, (q) =>
      q(`insert into public.exam_turns (session_id, turn_index, speaker, body) values ($1, 0, 'examiner', 'Bonjour')`, [
        sessionId,
      ]),
    );
    // B tries to write into A's session, even claiming it as their own row.
    await rejects(
      as('authenticated', B, (q) =>
        q(`insert into public.exam_turns (session_id, turn_index, speaker, body) values ($1, 1, 'learner', 'hack')`, [
          sessionId,
        ]),
      ),
      /row-level security/,
    );
    const bTurns = await as('authenticated', B, (q) => q(`select * from public.exam_turns`));
    assert.equal(bTurns.rows.length, 0);
    const aTurns = await as('authenticated', A, (q) => q(`select * from public.exam_turns`));
    assert.equal(aTurns.rows.length, 1);
  });
});

describe('ai quotas', () => {
  it('users can read but not write their usage', async () => {
    await rejects(
      as('authenticated', A, (q) =>
        q(`insert into public.ai_usage (user_id, day, kind, count) values ($1, current_date, 'grade-writing', 0)`, [A]),
      ),
      /row-level security/,
    );
  });

  it('users cannot call consume_ai_quota', async () => {
    await rejects(
      as('authenticated', A, (q) => q(`select public.consume_ai_quota($1, 'grade-writing', 100)`, [A])),
      /permission denied/,
    );
  });

  it('the service role takes quota until the limit, then gets false', async () => {
    const take = () =>
      as('service_role', null, (q) =>
        q<{ ok: boolean }>(`select public.consume_ai_quota($1, 'examiner-turn', 2) as ok`, [A]),
      ).then((r) => r.rows[0]!.ok);
    assert.equal(await take(), true);
    assert.equal(await take(), true);
    assert.equal(await take(), false);
    const usage = await as('authenticated', A, (q) =>
      q<{ count: number }>(`select count from public.ai_usage where kind = 'examiner-turn'`),
    );
    assert.equal(usage.rows[0]!.count, 2);
    const other = await as('authenticated', B, (q) => q(`select * from public.ai_usage`));
    assert.equal(other.rows.length, 0);
  });

  it('a zero limit always refuses', async () => {
    const r = await as('service_role', null, (q) =>
      q<{ ok: boolean }>(`select public.consume_ai_quota($1, 'transcribe', 0) as ok`, [B]),
    );
    assert.equal(r.rows[0]!.ok, false);
  });
});

describe('global AI cap (take_ai_quota)', () => {
  const take = (user: string, kind: string, limit: number, globalLimit: number) =>
    as('service_role', null, (q) =>
      q<{ r: string }>(`select public.take_ai_quota($1, $2, $3, $4) as r`, [user, kind, limit, globalLimit]),
    ).then((res) => res.rows[0]!.r);
  const globalCalls = () =>
    as('service_role', null, (q) =>
      q<{ calls: number }>(`select calls from public.ai_usage_global where day = (now() at time zone 'utc')::date`),
    ).then((res) => res.rows[0]?.calls ?? 0);
  const userCount = (user: string, kind: string) =>
    as('service_role', null, (q) =>
      q<{ count: number }>(`select count from public.ai_usage where user_id = $1 and kind = $2`, [user, kind]),
    ).then((res) => res.rows[0]?.count ?? 0);

  it('users cannot call take_ai_quota or read the global counter', async () => {
    await rejects(
      as('authenticated', A, (q) => q(`select public.take_ai_quota($1, 'grade-writing', 10, 100)`, [A])),
      /permission denied/,
    );
    await rejects(as('authenticated', A, (q) => q(`select * from public.ai_usage_global`)), /permission denied/);
    await rejects(as('anon', null, (q) => q(`select * from public.ai_usage_global`)), /permission denied/);
  });

  it('counts calls from every user against one daily cap', async () => {
    const start = await globalCalls();
    assert.equal(await take(A, 'grade-writing', 10, start + 2), 'ok');
    assert.equal(await take(B, 'grade-writing', 10, start + 2), 'ok');
    assert.equal(await globalCalls(), start + 2);
    // Cap reached: refused for both users, and neither the counter nor their quota moves.
    const beforeB = await userCount(B, 'grade-writing');
    assert.equal(await take(B, 'grade-writing', 10, start + 2), 'global');
    assert.equal(await take(A, 'grade-writing', 10, start + 2), 'global');
    assert.equal(await globalCalls(), start + 2);
    assert.equal(await userCount(B, 'grade-writing'), beforeB);
  });

  it("a user's own limit refuses without using up the global cap", async () => {
    const start = await globalCalls();
    assert.equal(await take(A, 'grade-speaking', 1, start + 10), 'ok');
    assert.equal(await take(A, 'grade-speaking', 1, start + 10), 'user');
    assert.equal(await globalCalls(), start + 1);
    assert.equal(await userCount(A, 'grade-speaking'), 1);
  });

  it('a global limit of 0 turns AI off for everyone', async () => {
    const start = await globalCalls();
    assert.equal(await take(B, 'examiner-turn', 150, 0), 'global');
    assert.equal(await globalCalls(), start);
  });
});

describe('listening audio', () => {
  it('is a public bucket that users and guests cannot write to', async () => {
    const bucket = await db.query<{ public: boolean }>(`select public from storage.buckets where id = 'listening-audio'`);
    assert.equal(bucket.rows[0]?.public, true);
    await rejects(
      as('authenticated', A, (q) =>
        q(`insert into storage.objects (bucket_id, name) values ('listening-audio', 'co-a1-gare/x.wav')`),
      ),
      /row-level security/,
    );
    await rejects(
      as('anon', null, (q) => q(`insert into storage.objects (bucket_id, name) values ('listening-audio', 'co-a1-gare/x.wav')`)),
      /row-level security|permission denied/,
    );
  });

  it('counts partner-turn (V2 conversation partner) as an AI quota kind', async () => {
    const r = await as('service_role', null, (q) =>
      q<{ r: string }>(`select public.take_ai_quota($1, 'partner-turn', 200, 1000) as r`, [A]),
    );
    assert.equal(r.rows[0]!.r, 'ok');
  });

  it('counts listening-audio as an AI quota kind', async () => {
    const r = await as('service_role', null, (q) =>
      q<{ r: string }>(`select public.take_ai_quota($1, 'listening-audio', 20, 1000) as r`, [B]),
    );
    assert.equal(r.rows[0]!.r, 'ok');
  });
});

describe('recordings storage', () => {
  it('users can only write and read inside their own folder', async () => {
    await as('authenticated', A, (q) =>
      q(`insert into storage.objects (bucket_id, name) values ('recordings', $1)`, [`${A}/eo-1.m4a`]),
    );
    await rejects(
      as('authenticated', A, (q) =>
        q(`insert into storage.objects (bucket_id, name) values ('recordings', $1)`, [`${B}/eo-1.m4a`]),
      ),
      /row-level security/,
    );
    const bSees = await as('authenticated', B, (q) => q(`select * from storage.objects`));
    assert.equal(bSees.rows.length, 0);
  });

  it('the bucket is private', async () => {
    const r = await db.query<{ public: boolean }>(`select public from storage.buckets where id = 'recordings'`);
    assert.equal(r.rows[0]!.public, false);
  });
});

describe('account deletion', () => {
  it('deleting the auth user removes all of their rows', async () => {
    await db.query(`delete from auth.users where id = $1`, [A]);
    for (const table of ['profiles', 'attempts', 'submissions', 'exam_sessions', 'exam_turns', 'ai_usage']) {
      const col = table === 'profiles' ? 'id' : 'user_id';
      const r = await db.query<{ n: number }>(`select count(*)::int as n from public.${table} where ${col} = $1`, [A]);
      assert.equal(r.rows[0]!.n, 0, `${table} still has rows for the deleted user`);
    }
  });
});
