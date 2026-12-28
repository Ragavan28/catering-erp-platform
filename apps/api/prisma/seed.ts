import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Rekha Caters AI-Powered Modular Catering ERP...');

  const tenant = await prisma.tenant.upsert({
    where: { code: 'REKHA-CATERS' },
    update: { name: 'Rekha Caters Enterprise Pvt Ltd' },
    create: {
      code: 'REKHA-CATERS',
      name: 'Rekha Caters Enterprise Pvt Ltd',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      settings: {
        theme: 'LIGHT',
        primaryColor: '#0F2547',
        defaultTaxPercent: 5,
      },
    },
  });

  const ownerRole = await prisma.role.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'OWNER' } },
    update: {},
    create: {
      tenantId: tenant.id,
      code: 'OWNER',
      name: 'Business Owner',
      description: 'Full access to all modules, approvals, workflows, and configurations',
      permissions: ['*'],
      isSystem: true,
    },
  });

  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const owner = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'owner@rekhacaters.com' } },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'owner@rekhacaters.com',
      name: 'Rekha Sundaram',
      passwordHash: adminPassword,
      isActive: true,
    },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: owner.id, roleId: ownerRole.id } },
    update: {},
    create: { userId: owner.id, roleId: ownerRole.id },
  });

  // Seed Client Companies
  const abc = await prisma.company.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'ABC-TECH' } },
    update: {},
    create: {
      tenantId: tenant.id,
      code: 'ABC-TECH',
      name: 'ABC Technologies Pvt Ltd',
      industry: 'IT & Software',
      contactName: 'Priya Menon',
      contactEmail: 'priya@abctech.com',
      contactPhone: '+91 98400 11223',
      taxId: '33AAACA1234F1Z5',
      billingCurrency: 'INR',
      paymentTermsDays: 30,
      customAttributes: { cateringTier: 'PREMIUM', spicePreference: 'MODERATE' },
    },
  });

  const xyz = await prisma.company.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'XYZ-MFG' } },
    update: {},
    create: {
      tenantId: tenant.id,
      code: 'XYZ-MFG',
      name: 'XYZ Industrial Manufacturing',
      industry: 'Automotive Manufacturing',
      contactName: 'Suresh Nair',
      contactEmail: 'suresh@xyzmfg.in',
      contactPhone: '+91 98400 44556',
      taxId: '33AAACX9876B1Z2',
      billingCurrency: 'INR',
      paymentTermsDays: 15,
      customAttributes: { cateringTier: 'INDUSTRIAL_STANDARD', shiftCount: 3 },
    },
  });

  await prisma.companyLocation.upsert({
    where: { tenantId_companyId_code: { tenantId: tenant.id, companyId: abc.id, code: 'ABC-CHN-01' } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: abc.id,
      code: 'ABC-CHN-01',
      name: 'Chennai OMR Campus',
      address: 'Tower B, IT Expressway, Sholinganallur',
      city: 'Chennai',
      state: 'Tamil Nadu',
      capacity: 650,
    },
  });

  await prisma.companyLocation.upsert({
    where: { tenantId_companyId_code: { tenantId: tenant.id, companyId: xyz.id, code: 'XYZ-SRI-01' } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: xyz.id,
      code: 'XYZ-SRI-01',
      name: 'Sriperumbudur Plant Mess',
      address: 'SIPCOT Industrial Park Phase II',
      city: 'Sriperumbudur',
      state: 'Tamil Nadu',
      capacity: 1200,
    },
  });

  // Seed Core Contracts
  await prisma.clientContract.upsert({
    where: { tenantId_contractNumber: { tenantId: tenant.id, contractNumber: 'CTR-ABC-2026-01' } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: abc.id,
      contractNumber: 'CTR-ABC-2026-01',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      breakfastRate: 68,
      lunchRate: 135,
      dinnerRate: 120,
      snacksRate: 42,
      minDailyMeals: 300,
      maxDailyMeals: 650,
      overageApprovalThresholdPct: 10,
      billingCycle: 'MONTHLY',
      taxPercent: 5,
    },
  });

  await prisma.clientContract.upsert({
    where: { tenantId_contractNumber: { tenantId: tenant.id, contractNumber: 'CTR-XYZ-2026-01' } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: xyz.id,
      contractNumber: 'CTR-XYZ-2026-01',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      breakfastRate: 58,
      lunchRate: 115,
      dinnerRate: 108,
      snacksRate: 35,
      minDailyMeals: 600,
      maxDailyMeals: 1200,
      overageApprovalThresholdPct: 8,
      billingCycle: 'MONTHLY',
      taxPercent: 5,
    },
  });

  // Seed Food Items with Image References
  const foodCatalog = [
    { code: 'IDLI', name: 'Soft Idli & Sambar', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 45, img: '/images/idli.jpg' },
    { code: 'DOSA', name: 'Masala Dosa', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 65, img: '/images/dosa.jpg' },
    { code: 'PONGAL', name: 'Ven Pongal & Chutney', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 55, img: '/images/pongal.jpg' },
    { code: 'POORI', name: 'Poori Masala', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 60, img: '/images/poori.jpg' },
    { code: 'VEG-MEAL', name: 'South Indian Veg Meals', category: 'COMBO_MEAL', dietaryType: 'VEG', basePrice: 125, img: '/images/veg-meals.jpg' },
    { code: 'CHK-BIRYANI', name: 'Chicken Dum Biryani', category: 'BIRYANI', dietaryType: 'NON_VEG', basePrice: 185, img: '/images/chicken-biryani.jpg' },
    { code: 'CHAPATI', name: 'Chapati & Veg Kurma', category: 'BREAD', dietaryType: 'VEG', basePrice: 95, img: '/images/chapati-kurma.jpg' },
    { code: 'CHK-CURRY', name: 'Spicy Chicken Curry', category: 'CURRY', dietaryType: 'NON_VEG', basePrice: 145, img: '/images/chicken-curry.jpg' },
  ];

  for (const item of foodCatalog) {
    await prisma.foodItem.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: item.code } },
      update: {},
      create: {
        tenantId: tenant.id,
        code: item.code,
        name: item.name,
        category: item.category,
        dietaryType: item.dietaryType,
        basePrice: item.basePrice,
        servingUnit: 'plate',
        prepTimeMinutes: 25,
        isAvailable: true,
        primaryImageUrl: item.img,
        imageAltText: `${item.name} served fresh for corporate catering`,
      },
    });
  }

  // Seed Inventory Items
  const invItems = [
    { sku: 'INV-RICE-01', name: 'Sona Masoori Rice', category: 'GRAINS', unit: 'kg', qty: 420, min: 150, cost: 58 },
    { sku: 'INV-ONION-01', name: 'Red Onion', category: 'VEGETABLES', unit: 'kg', qty: 48, min: 60, cost: 32 },
    { sku: 'INV-TOMATO-01', name: 'Farm Fresh Tomato', category: 'VEGETABLES', unit: 'kg', qty: 35, min: 50, cost: 28 },
    { sku: 'INV-CHK-01', name: 'Fresh Chicken (Curry Cut)', category: 'MEAT_POULTRY', unit: 'kg', qty: 92, min: 45, cost: 225 },
    { sku: 'INV-OIL-01', name: 'Refined Sunflower Oil', category: 'OILS', unit: 'L', qty: 110, min: 40, cost: 142 },
    { sku: 'INV-LPG-01', name: 'Commercial LPG Cylinder (19kg)', category: 'FUEL_LPG', unit: 'cyl', qty: 6, min: 8, cost: 1790 },
  ];

  for (const inv of invItems) {
    await prisma.inventoryItem.upsert({
      where: { tenantId_sku: { tenantId: tenant.id, sku: inv.sku } },
      update: {},
      create: {
        tenantId: tenant.id,
        sku: inv.sku,
        name: inv.name,
        category: inv.category,
        unit: inv.unit,
        currentQuantity: inv.qty,
        minimumQuantity: inv.min,
        reorderQuantity: inv.min * 2,
        unitCost: inv.cost,
      },
    });
  }

  // Seed Supplier
  await prisma.supplier.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: 'SUP-FRESH-01' } },
    update: {},
    create: {
      tenantId: tenant.id,
      code: 'SUP-FRESH-01',
      name: 'Kaveri Agro & Fresh Supplies',
      category: 'GRAINS_VEG',
      contactName: 'Karthik Subramanian',
      contactEmail: 'orders@kaveriagro.in',
      contactPhone: '+91 94440 22334',
      rating: 4.6,
      paymentTermsDays: 15,
    },
  });

  // Seed Core Ledger Accounts
  const accounts = [
    { code: '1000', name: 'Cash & Bank', type: 'ASSET', balance: 1450000 },
    { code: '1200', name: 'Accounts Receivable', type: 'ASSET', balance: 625000 },
    { code: '4000', name: 'Catering Revenue', type: 'REVENUE', balance: 2840000 },
    { code: '5000', name: 'Food & Ingredient Cost', type: 'EXPENSE', balance: 1320000 },
    { code: '5100', name: 'Kitchen Labor & Salaries', type: 'EXPENSE', balance: 540000 },
    { code: '5200', name: 'Utilities, LPG & Overhead', type: 'EXPENSE', balance: 195000 },
  ];

  for (const acc of accounts) {
    await prisma.ledgerAccount.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: acc.code } },
      update: {},
      create: { tenantId: tenant.id, ...acc },
    });
  }

  console.log('Seed complete for tenant:', tenant.name);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
