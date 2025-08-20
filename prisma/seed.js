const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create subscription plans
  console.log('📋 Creating subscription plans...');
  const plans = await Promise.all([
    prisma.subscriptionPlan.upsert({
      where: { id: 'free-plan' },
      update: {},
      create: {
        id: 'free-plan',
        name: 'Free',
        price: 0,
        interval: 'month',
        stripePriceId: 'price_free',
        features: ['Basic budget tracking', 'Up to 3 budget categories', 'Simple reports'],
        isActive: true
      }
    }),
    prisma.subscriptionPlan.upsert({
      where: { id: 'basic-plan' },
      update: {},
      create: {
        id: 'basic-plan',
        name: 'Basic',
        price: 9.99,
        interval: 'month',
        stripePriceId: 'price_basic_monthly',
        features: ['Unlimited budget categories', 'Advanced analytics', 'Export reports', 'Email notifications'],
        isActive: true
      }
    }),
    prisma.subscriptionPlan.upsert({
      where: { id: 'pro-plan' },
      update: {},
      create: {
        id: 'pro-plan',
        name: 'Pro',
        price: 19.99,
        interval: 'month',
        stripePriceId: 'price_pro_monthly',
        features: ['Everything in Basic', 'AI-powered insights', 'Bank account integration', 'Custom categories', 'Advanced forecasting'],
        isActive: true
      }
    }),
    prisma.subscriptionPlan.upsert({
      where: { id: 'enterprise-plan' },
      update: {},
      create: {
        id: 'enterprise-plan',
        name: 'Enterprise',
        price: 49.99,
        interval: 'month',
        stripePriceId: 'price_enterprise_monthly',
        features: ['Everything in Pro', 'Unlimited team members', 'Custom integrations', 'Dedicated account manager', 'Advanced security features'],
        isActive: true
      }
    })
  ]);

  console.log(`✅ Created ${plans.length} subscription plans`);

  // Create demo user
  console.log('👤 Creating demo user...');
  const hashedPassword = await bcrypt.hash('Demo123!', 12);
  
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@budgetwisepro.com' },
    update: {},
    create: {
      email: 'demo@budgetwisepro.com',
      name: 'Demo User',
      passwordHash: hashedPassword,
      emailVerified: true,
      subscriptionStatus: 'PRO',
      subscriptionPlan: 'pro',
      timezone: 'America/New_York',
      currency: 'USD',
      language: 'en'
    }
  });

  console.log('✅ Created demo user');

  // Create default categories
  console.log('🏷️ Creating default categories...');
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { id: 'food-dining' },
      update: {},
      create: {
        id: 'food-dining',
        name: 'Food & Dining',
        type: 'EXPENSE',
        color: '#EF4444',
        icon: '🍽️',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'transportation' },
      update: {},
      create: {
        id: 'transportation',
        name: 'Transportation',
        type: 'EXPENSE',
        color: '#3B82F6',
        icon: '🚗',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'entertainment' },
      update: {},
      create: {
        id: 'entertainment',
        name: 'Entertainment',
        type: 'EXPENSE',
        color: '#8B5CF6',
        icon: '🎬',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'shopping' },
      update: {},
      create: {
        id: 'shopping',
        name: 'Shopping',
        type: 'EXPENSE',
        color: '#F59E0B',
        icon: '🛍️',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'utilities' },
      update: {},
      create: {
        id: 'utilities',
        name: 'Utilities',
        type: 'EXPENSE',
        color: '#10B981',
        icon: '⚡',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'salary' },
      update: {},
      create: {
        id: 'salary',
        name: 'Salary',
        type: 'INCOME',
        color: '#059669',
        icon: '💰',
        isDefault: true,
        userId: demoUser.id
      }
    }),
    prisma.category.upsert({
      where: { id: 'freelance' },
      update: {},
      create: {
        id: 'freelance',
        name: 'Freelance',
        type: 'INCOME',
        color: '#7C3AED',
        icon: '💼',
        isDefault: true,
        userId: demoUser.id
      }
    })
  ]);

  console.log(`✅ Created ${categories.length} default categories`);

  // Create demo accounts
  console.log('🏦 Creating demo accounts...');
  const accounts = await Promise.all([
    prisma.account.upsert({
      where: { id: 'checking-account' },
      update: {},
      create: {
        id: 'checking-account',
        name: 'Main Checking',
        type: 'CHECKING',
        balance: 5000.00,
        currency: 'USD',
        userId: demoUser.id
      }
    }),
    prisma.account.upsert({
      where: { id: 'savings-account' },
      update: {},
      create: {
        id: 'savings-account',
        name: 'Savings Account',
        type: 'SAVINGS',
        balance: 15000.00,
        currency: 'USD',
        userId: demoUser.id
      }
    }),
    prisma.account.upsert({
      where: { id: 'credit-card' },
      update: {},
      create: {
        id: 'credit-card',
        name: 'Credit Card',
        type: 'CREDIT_CARD',
        balance: -2500.00,
        currency: 'USD',
        userId: demoUser.id
      }
    })
  ]);

  console.log(`✅ Created ${accounts.length} demo accounts`);

  // Create demo budgets
  console.log('📊 Creating demo budgets...');
  const budgets = await Promise.all([
    prisma.budget.upsert({
      where: { id: 'monthly-expenses' },
      update: {},
      create: {
        id: 'monthly-expenses',
        name: 'Monthly Expenses',
        amount: 3000.00,
        spent: 1850.00,
        remaining: 1150.00,
        period: 'MONTHLY',
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        notes: 'General monthly spending budget',
        userId: demoUser.id
      }
    }),
    prisma.budget.upsert({
      where: { id: 'food-budget' },
      update: {},
      create: {
        id: 'food-budget',
        name: 'Food & Dining',
        amount: 600.00,
        spent: 420.00,
        remaining: 180.00,
        period: 'MONTHLY',
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        notes: 'Monthly food and restaurant budget',
        userId: demoUser.id
      }
    }),
    prisma.budget.upsert({
      where: { id: 'entertainment-budget' },
      update: {},
      create: {
        id: 'entertainment-budget',
        name: 'Entertainment',
        amount: 300.00,
        spent: 180.00,
        remaining: 120.00,
        period: 'MONTHLY',
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        notes: 'Monthly entertainment and leisure budget',
        userId: demoUser.id
      }
    })
  ]);

  console.log(`✅ Created ${budgets.length} demo budgets`);

  // Associate categories with budgets
  console.log('🔗 Associating categories with budgets...');
  await Promise.all([
    prisma.category.update({
      where: { id: 'food-dining' },
      data: { budgetId: 'food-budget' }
    }),
    prisma.category.update({
      where: { id: 'entertainment' },
      data: { budgetId: 'entertainment-budget' }
    })
  ]);

  // Create demo transactions
  console.log('💳 Creating demo transactions...');
  const transactions = await Promise.all([
    prisma.transaction.upsert({
      where: { id: 'transaction-1' },
      update: {},
      create: {
        id: 'transaction-1',
        amount: 85.50,
        type: 'EXPENSE',
        description: 'Grocery shopping at Whole Foods',
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        categoryId: 'food-dining',
        budgetId: 'food-budget',
        accountId: 'checking-account',
        userId: demoUser.id
      }
    }),
    prisma.transaction.upsert({
      where: { id: 'transaction-2' },
      update: {},
      create: {
        id: 'transaction-2',
        amount: 45.00,
        type: 'EXPENSE',
        description: 'Dinner at Italian restaurant',
        date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        categoryId: 'food-dining',
        budgetId: 'food-budget',
        accountId: 'credit-card',
        userId: demoUser.id
      }
    }),
    prisma.transaction.upsert({
      where: { id: 'transaction-3' },
      update: {},
      create: {
        id: 'transaction-3',
        amount: 25.00,
        type: 'EXPENSE',
        description: 'Movie tickets',
        date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        categoryId: 'entertainment',
        budgetId: 'entertainment-budget',
        accountId: 'checking-account',
        userId: demoUser.id
      }
    }),
    prisma.transaction.upsert({
      where: { id: 'transaction-4' },
      update: {},
      create: {
        id: 'transaction-4',
        amount: 3500.00,
        type: 'INCOME',
        description: 'Monthly salary',
        date: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        categoryId: 'salary',
        accountId: 'checking-account',
        userId: demoUser.id
      }
    }),
    prisma.transaction.upsert({
      where: { id: 'transaction-5' },
      update: {},
      create: {
        id: 'transaction-5',
        amount: 500.00,
        type: 'INCOME',
        description: 'Freelance web design project',
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        categoryId: 'freelance',
        accountId: 'checking-account',
        userId: demoUser.id
      }
    })
  ]);

  console.log(`✅ Created ${transactions.length} demo transactions`);

  // Create demo goals
  console.log('🎯 Creating demo goals...');
  const goals = await Promise.all([
    prisma.goal.upsert({
      where: { id: 'emergency-fund' },
      update: {},
      create: {
        id: 'emergency-fund',
        name: 'Emergency Fund',
        targetAmount: 10000.00,
        currentAmount: 15000.00,
        targetDate: new Date(new Date().getFullYear() + 1, 0, 1),
        isCompleted: true,
        notes: '6 months of living expenses saved',
        userId: demoUser.id
      }
    }),
    prisma.goal.upsert({
      where: { id: 'vacation-fund' },
      update: {},
      create: {
        id: 'vacation-fund',
        name: 'Vacation Fund',
        targetAmount: 3000.00,
        currentAmount: 1200.00,
        targetDate: new Date(new Date().getFullYear(), 5, 1), // June 1st
        isCompleted: false,
        notes: 'Summer vacation to Europe',
        userId: demoUser.id
      }
    })
  ]);

  console.log(`✅ Created ${goals.length} demo goals`);

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Summary:');
  console.log(`- ${plans.length} subscription plans`);
  console.log(`- 1 demo user (demo@budgetwisepro.com / Demo123!)`);
  console.log(`- ${categories.length} default categories`);
  console.log(`- ${accounts.length} demo accounts`);
  console.log(`- ${budgets.length} demo budgets`);
  console.log(`- ${transactions.length} demo transactions`);
  console.log(`- ${goals.length} demo goals`);
  console.log('\n🔑 Demo Login:');
  console.log('Email: demo@budgetwisepro.com');
  console.log('Password: Demo123!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
