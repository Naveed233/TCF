/**
 * POST {} → { deleted: true }
 * Deletes the caller's recordings and auth user. Database rows go with the user
 * (ON DELETE CASCADE). Required by Google Play for apps with accounts.
 */
import { handler, HttpError, json } from '../_shared/http.ts';
import { requireUser, serviceClient } from '../_shared/supabase.ts';

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const admin = serviceClient();

    // Storage objects are not removed by the cascade: delete the user's folder first.
    const { data: files, error: listError } = await admin.storage.from('recordings').list(user.id, { limit: 1000 });
    if (listError) {
      console.error('List recordings failed', listError);
      throw new HttpError(500, 'delete-failed', 'Could not delete your recordings. Please try again.');
    }
    if (files && files.length > 0) {
      const { error: removeError } = await admin.storage.from('recordings').remove(files.map((f) => `${user.id}/${f.name}`));
      if (removeError) {
        console.error('Remove recordings failed', removeError);
        throw new HttpError(500, 'delete-failed', 'Could not delete your recordings. Please try again.');
      }
    }

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error('Delete user failed', error);
      throw new HttpError(500, 'delete-failed', 'Could not delete your account. Please try again.');
    }
    return json({ deleted: true });
  }),
);
