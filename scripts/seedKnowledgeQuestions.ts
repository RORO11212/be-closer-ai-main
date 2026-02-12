import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!serviceAccountPath) {
  console.error('Set GOOGLE_APPLICATION_CREDENTIALS env var to your service account JSON path.');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccountPath),
});

const db = admin.firestore();

interface SeedQuestion {
  id: string;
  category: string;
  question: { en: string; he: string };
  expertAnswer: { en: string; he: string };
  tags?: string[];
  riskLevel?: 'low' | 'medium' | 'high';
  order: number;
}

async function seed() {
  const seedPath = path.resolve(__dirname, '../seed/knowledgeQuestions.seed.json');
  const raw = fs.readFileSync(seedPath, 'utf-8');
  const questions: SeedQuestion[] = JSON.parse(raw);

  let created = 0;
  let updated = 0;

  const batch = db.batch();

  for (const q of questions) {
    const ref = db.collection('knowledgeQuestions').doc(q.id);
    const snap = await ref.get();

    const data: Record<string, any> = {
      category: q.category,
      question: q.question,
      expertAnswer: q.expertAnswer,
      tags: q.tags || [],
      order: q.order,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (q.riskLevel) {
      data.riskLevel = q.riskLevel;
    }

    if (snap.exists) {
      batch.update(ref, data);
      updated++;
    } else {
      data.createdAt = admin.firestore.FieldValue.serverTimestamp();
      batch.set(ref, data);
      created++;
    }
  }

  await batch.commit();

  console.log(`Seed complete: ${created} created, ${updated} updated, ${questions.length} total.`);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
