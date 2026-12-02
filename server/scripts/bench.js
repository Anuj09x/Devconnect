import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Post from '../src/models/Post.js';

const USERS = 500;
const POSTS = 50000;

await mongoose.connect(process.env.MONGO_URI, { dbName: 'devconnect_bench' });
await Promise.all([User.init(), Post.init()]);
await User.deleteMany({});
await Post.deleteMany({});

console.log('Seeding data, please wait...');
const users = await User.insertMany(
  Array.from({ length: USERS }, (_, i) => ({
    name: `User ${i}`,
    email: `user${i}@bench.test`,
  }))
);

for (let b = 0; b < POSTS / 5000; b++) {
  const batch = Array.from({ length: 5000 }, (_, i) => ({
    author: users[Math.floor(Math.random() * USERS)]._id,
    content: `Benchmark post ${b * 5000 + i}`,
  }));
  await Post.insertMany(batch, { ordered: false });
  console.log(`  inserted ${(b + 1) * 5000} posts`);
}

// the user follows 5 people (like the real feed query)
const following = users.slice(0, 5).map((u) => u._id);

async function run(label, hint) {
  const times = [];
  let stats;
  for (let i = 0; i < 5; i++) {
    stats = await Post.find({ author: { $in: following } })
      .sort({ _id: -1 })
      .limit(11)
      .hint(hint)
      .explain('executionStats');
    times.push(stats.executionStats.executionTimeMillis);
  }
  const s = stats.executionStats;
  console.log(`\n${label}`);
  console.log('  documents examined:', s.totalDocsExamined);
  console.log('  index keys examined:', s.totalKeysExamined);
  console.log('  time per run (ms):', times.join(', '));
}

await run('WITHOUT compound index (only _id index)', { _id: 1 });
await run('WITH compound index {author, _id}', { author: 1, _id: -1 });

await mongoose.connection.dropDatabase();
await mongoose.disconnect();
console.log('\nDone. Benchmark database deleted.');