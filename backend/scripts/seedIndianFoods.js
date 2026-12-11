require("dotenv").config();

const mongoose = require("mongoose");
const { seedIndianFoods } = require("../utils/indianFoodService");

async function main() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required to seed the Indian food collection");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const result = await seedIndianFoods();
  console.log(`Indian food catalog ready; inserted ${result.upsertedCount} new records.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(`Indian food catalog seeding failed: ${error.message}`);
  if (mongoose.connection.readyState) await mongoose.disconnect();
  process.exitCode = 1;
});
