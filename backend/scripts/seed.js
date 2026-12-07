/**
 * DataForge — MongoDB Atlas Database Seeder
 * Creates explicit development fixtures only; never seeds measured evaluation results.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Dataset from '../models/Dataset.js';

async function seed() {
  console.log('====================================================');
  console.log('🌱 Starting DataForge MongoDB Atlas Seeding Pipeline');
  console.log('====================================================');

  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Demo seeding requires an isolated development database and ALLOW_DEMO_SEED=true');
  }
  const password = process.env.DEMO_SEED_PASSWORD;
  if (!password || password.length < 16) throw new Error('Set a unique DEMO_SEED_PASSWORD of at least 16 characters');
  const conn = await connectDB();
  if (!conn) {
    console.error('❌ Failed to connect to MongoDB. Aborting seeding.');
    process.exit(1);
  }

  try {
    // 1. Seed Users
    console.log('\n1️⃣ Seeding Default Users...');
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash(password, salt);
    const researcherPasswordHash = await bcrypt.hash(password, salt);

    const admin = await User.findOneAndUpdate(
      { email: 'fixture-owner@example.test' },
      {
        name: 'Lead Data Architect',
        email: 'fixture-owner@example.test',
        password: adminPasswordHash,
        role: 'user',
      },
      { upsert: true, new: true }
    );

    const researcher = await User.findOneAndUpdate(
      { email: 'fixture-researcher@example.test' },
      {
        name: 'Senior ML Researcher',
        email: 'fixture-researcher@example.test',
        password: researcherPasswordHash,
        role: 'user',
      },
      { upsert: true, new: true }
    );
    console.log(`✓ Admin: fixture-owner@example.test (Role: ${admin.role})`);
    console.log(`✓ Researcher: fixture-researcher@example.test (Role: ${researcher.role})`);

    // 2. Seed Customer Churn Benchmark Dataset
    console.log('\n2️⃣ Seeding Benchmark Datasets...');
    const churnHeaders = ['AccountAgeMonths', 'MonthlyCharges', 'UsageHours', 'SupportTickets', 'ContractType', 'ChurnRisk'];
    const churnRows = [];
    for (let i = 0; i < 280; i++) {
      const isHigh = i < 28;
      const isMed = i >= 28 && i < 84;
      churnRows.push([
        isHigh ? 6 : isMed ? 14 : 36,
        isHigh ? 110.5 : isMed ? 75.0 : 45.2,
        isHigh ? 18.0 : isMed ? 45.5 : 82.0,
        isHigh ? 7 : isMed ? 3 : 1,
        isHigh ? 'Month-to-Month' : isMed ? 'One-Year' : 'Two-Year',
        isHigh ? 'High' : isMed ? 'Medium' : 'Low',
      ]);
    }

    const churnDataset = await Dataset.findOneAndUpdate(
      { name: 'Customer Churn Benchmark' },
      {
        name: 'Customer Churn Benchmark',
        filename: 'customer_churn_benchmark.csv',
        sizeBytes: 15420,
        rowCount: 280,
        columnCount: 6,
        headers: churnHeaders,
        columns: [
          { name: 'AccountAgeMonths', dataType: 'numeric', nullCount: 0, missingPct: 0, min: 1, max: 60, mean: 28.4, std: 14.2 },
          { name: 'MonthlyCharges', dataType: 'numeric', nullCount: 0, missingPct: 0, min: 25.0, max: 125.0, mean: 58.6, std: 24.1 },
          { name: 'UsageHours', dataType: 'numeric', nullCount: 0, missingPct: 0, min: 5.0, max: 120.0, mean: 65.2, std: 28.5 },
          { name: 'SupportTickets', dataType: 'numeric', nullCount: 0, missingPct: 0, min: 0, max: 12, mean: 2.1, std: 1.8 },
          {
            name: 'ContractType',
            dataType: 'categorical',
            nullCount: 0,
            missingPct: 0,
            uniqueCount: 3,
            classBalance: [
              { value: 'Two-Year', count: 196, pct: 70 },
              { value: 'One-Year', count: 56, pct: 20 },
              { value: 'Month-to-Month', count: 28, pct: 10 },
            ],
          },
          {
            name: 'ChurnRisk',
            dataType: 'categorical',
            nullCount: 0,
            missingPct: 0,
            uniqueCount: 3,
            classBalance: [
              { value: 'Low', count: 196, pct: 70 },
              { value: 'Medium', count: 56, pct: 20 },
              { value: 'High', count: 28, pct: 10 },
            ],
          },
        ],
        dataMatrix: churnRows,
        createdBy: admin._id,
      },
      { upsert: true, new: true }
    );
    console.log(`✓ Seeded Dataset: "${churnDataset.name}" (${churnDataset.rowCount} rows, ${churnDataset.columnCount} columns)`);

    // Only fixture datasets are seeded. Jobs/reports must be computed by the API.
    console.log('\n====================================================');
    console.log('🎉 MongoDB Atlas Seeding Completed Successfully!');
    console.log('====================================================\n');
  } catch (err) {
    console.error('Seeding error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('[MongoDB] Connection closed.');
  }
}

seed().catch(error => { console.error(error.message); process.exitCode = 1; });
