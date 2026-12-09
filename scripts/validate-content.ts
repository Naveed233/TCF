/**
 * Validates all bundled content: schemas (licence allowlist, provenance, item shape)
 * run when the modules load; cross-file checks run here. Exit code 1 on any problem.
 * Run: npm run validate:content
 */
async function main() {
  try {
    const content = await import('../packages/core/src/content.ts');
    const problems = content.contentProblems();
    const counts = {
      writingSets: content.WRITING_SETS.length,
      speakingPrompts: content.SPEAKING_PROMPTS.length,
      examinerProfiles: content.EXAMINER_PROFILES.length,
      phrases: content.PHRASES.length,
      readingItems: content.CE_ITEMS.length,
      listeningItems: content.CO_ITEMS.length,
    };
    console.log('Content counts:', counts);
    if (problems.length) {
      console.error('Content problems:\n- ' + problems.join('\n- '));
      process.exit(1);
    }
    console.log('Content OK');
  } catch (err) {
    console.error('Content failed schema validation:\n', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

void main();
