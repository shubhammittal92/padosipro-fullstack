import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TASKS: { name: string; category: string; description: string }[] = [
  // Home & Maintenance
  { category: 'Home & Maintenance', name: 'Plumbing Repair', description: 'Fix leaking taps, pipes, and blocked drains.' },
  { category: 'Home & Maintenance', name: 'Electrical Work', description: 'Wiring, switchboard, and fixture repairs by a licensed electrician.' },
  { category: 'Home & Maintenance', name: 'AC Service & Repair', description: 'Cleaning, gas refill, and servicing of air conditioners.' },
  { category: 'Home & Maintenance', name: 'Deep Home Cleaning', description: 'Full-house deep cleaning including kitchen and bathrooms.' },
  { category: 'Home & Maintenance', name: 'Pest Control', description: 'Treatment for cockroaches, termites, and mosquitoes.' },
  { category: 'Home & Maintenance', name: 'Carpentry', description: 'Furniture repair, assembly, and custom woodwork.' },

  // Errands & Delivery
  { category: 'Errands & Delivery', name: 'Grocery Shopping', description: 'Weekly grocery pickup and doorstep delivery.' },
  { category: 'Errands & Delivery', name: 'Medicine Pickup', description: 'Collect prescriptions and medicines from the pharmacy.' },
  { category: 'Errands & Delivery', name: 'Courier & Parcel Drop', description: 'Send or collect documents and packages on your behalf.' },
  { category: 'Errands & Delivery', name: 'Bill Payment Runs', description: 'Pay utility bills and submit forms in person.' },
  { category: 'Errands & Delivery', name: 'Laundry & Dry Cleaning', description: 'Pickup, wash, and delivery of clothes.' },

  // Personal & Wellness
  { category: 'Personal & Wellness', name: 'Home Salon & Grooming', description: 'Haircut, spa, and grooming services at home.' },
  { category: 'Personal & Wellness', name: 'Physiotherapy Session', description: 'At-home physiotherapy for recovery and mobility.' },
  { category: 'Personal & Wellness', name: 'Yoga & Fitness Trainer', description: 'Personal yoga or fitness sessions at home.' },
  { category: 'Personal & Wellness', name: 'Elderly Care Visit', description: 'Companion care and assistance for senior family members.' },
  { category: 'Personal & Wellness', name: 'Diet & Nutrition Consult', description: 'Personalized diet planning with a nutritionist.' },

  // Finance & Paperwork
  { category: 'Finance & Paperwork', name: 'Tax Filing Assistance', description: 'Help with income tax return preparation and filing.' },
  { category: 'Finance & Paperwork', name: 'Document Attestation', description: 'Notarization and attestation of official documents.' },
  { category: 'Finance & Paperwork', name: 'Insurance Advisory', description: 'Review and guidance on health and life insurance.' },
  { category: 'Finance & Paperwork', name: 'Bookkeeping', description: 'Monthly accounts and expense bookkeeping for households and small shops.' },
  { category: 'Finance & Paperwork', name: 'Bank Errand Assistance', description: 'Help with bank forms, KYC, and branch visits.' },

  // Events & Hospitality
  { category: 'Events & Hospitality', name: 'Event Catering', description: 'Food and catering arrangements for home events.' },
  { category: 'Events & Hospitality', name: 'Party Decoration', description: 'Balloon, floral, and theme decoration for celebrations.' },
  { category: 'Events & Hospitality', name: 'House Party Cleanup', description: 'Pre and post-event cleaning crew.' },
  { category: 'Events & Hospitality', name: 'Guest Hosting Support', description: 'Help managing guests, food, and logistics for gatherings.' }
];

async function main() {
  // Idempotent: clear and reseed the catalogue so ids are deterministic (1..N).
  await prisma.userTask.deleteMany();
  await prisma.task.deleteMany();
  await prisma.task.createMany({ data: TASKS });
  const count = await prisma.task.count();
  console.log(`Seeded ${count} tasks across ${new Set(TASKS.map((t) => t.category)).size} categories.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
