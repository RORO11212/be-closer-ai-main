import { initializeApp, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as fs from 'fs';
import * as path from 'path';

const COLLECTION = 'contentConfigs';

const CONFIG_FILES = [
  'question_bank',
  'flows',
  'scoring_rules',
  'repair_tasks',
  'ai_report_schema',
  'app_config',
  'session_setup',
  'heat_questions',
] as const;

async function main() {
  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
    || path.resolve(__dirname, '../serviceAccountKey.json');

  if (!fs.existsSync(saPath)) {
    console.error(`\nService account key not found at: ${saPath}`);
    console.error('To set up:');
    console.error('  1. Go to Firebase Console → Project Settings → Service Accounts');
    console.error('  2. Click "Generate new private key"');
    console.error('  3. Save the JSON file as mobile/serviceAccountKey.json');
    console.error('  OR set GOOGLE_APPLICATION_CREDENTIALS env var to the path\n');
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(saPath, 'utf-8')) as ServiceAccount;

  initializeApp({
    credential: cert(serviceAccount),
  });

  const db = getFirestore();
  const seedDir = path.resolve(__dirname, 'seed');

  let seeded = 0;
  let skipped = 0;

  for (const docId of CONFIG_FILES) {
    const filePath = path.join(seedDir, `${docId}.json`);

    if (!fs.existsSync(filePath)) {
      console.error(`  SKIP: ${docId} — file not found at ${filePath}`);
      skipped++;
      continue;
    }

    const fileData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const newVersion: number = typeof fileData.version === 'number' ? fileData.version : 1;

    const docRef = db.collection(COLLECTION).doc(docId);
    const existing = await docRef.get();

    if (existing.exists) {
      const existingVersion = existing.data()?.version ?? 0;
      if (existingVersion >= newVersion) {
        console.log(`  SKIP: ${docId} — existing version ${existingVersion} >= seed version ${newVersion}`);
        skipped++;
        continue;
      }
      console.log(`  UPDATE: ${docId} — v${existingVersion} → v${newVersion}`);
    } else {
      console.log(`  CREATE: ${docId} — v${newVersion}`);
    }

    await docRef.set({
      ...fileData,
      version: newVersion,
      updatedAt: new Date().toISOString(),
    });

    seeded++;
  }

  console.log(`\nDone. Seeded: ${seeded}, Skipped: ${skipped}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
