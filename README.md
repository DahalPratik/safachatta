# Safa Chatta (सफा चट्ट)

<div align="center">

# 🗑️ Safa Chatta

### *A Digitized Pay-As-You-Throw (PAYT) Smart Waste Management & Civic Integration Platform*

**Built for SDG 11: Sustainable Cities and Communities**

![React Native](https://img.shields.io/badge/React%20Native-0.7x-blue?logo=react)
![Expo](https://img.shields.io/badge/Expo-Latest-black?logo=expo)
![Supabase](https://img.shields.io/badge/Supabase-Realtime-green?logo=supabase)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue?logo=postgresql)
![License](https://img.shields.io/badge/License-MIT-yellow)

</div>

---

## 📌 Overview

**Safa Chatta** modernizes municipal solid waste management by bridging the gap between civic infrastructure, informal waste workers, and everyday citizens.

Moving away from flat-rate municipal waste taxes, Safa Chatta introduces a **Digitized Pay-As-You-Throw (PAYT)** model adapted for South Asian urban centers.

By linking QR-coded household disposal bags directly to digital wallets (like **eSewa**) and utilizing real-time **Supabase WebSockets**, the platform creates an immediate economic incentive for waste segregation:

> **Citizens pay for what they pollute and earn from what they recycle.**

---

## 🎯 Problem Statement

Traditional municipal waste systems often suffer from:

- ❌ Flat-rate taxation regardless of waste generated
- ❌ Poor waste segregation practices
- ❌ Lack of accountability and transparency
- ❌ Inefficient collection routes
- ❌ Limited citizen engagement
- ❌ Underutilization of recyclable resources

Safa Chatta addresses these challenges through digital transformation, real-time monitoring, and incentive-driven waste management.

---

## 🚀 Key Features

### 📱 Citizen Mobile Application (React Native / Expo)

#### 🏠 Real-Time Wallet Dashboard
- Displays current wallet balance linked to municipal disposal accounts.
- Updates instantly using Supabase Realtime WebSockets.
- Shows deductions, rebates, and wallet activity.

#### 📜 Dynamic Waste History
- Daily, weekly, and monthly waste tracking.
- Categorized into:
  - 🌱 Organic Waste
  - 🗑️ Inorganic Waste
  - ♻️ Recyclable Waste
- Visual cost and impact analytics.

#### 🛒 Green Marketplace
Citizens can:
- Purchase organic compost.
- Buy Vermicompost.
- Buy Neem Cake.
- Order replacement QR waste bags.
- Redeem wallet credits.

#### 🛡️ Civic Support & Safa Bot
- Report missed collections.
- Report stolen or damaged QR bags.
- Submit civic complaints.
- AI-powered Safa Bot for waste segregation guidance.

---

### 🏛️ Municipal & Facility Integration

#### 🗑️ Instant QR Bag Scanning (RPC Engine)

When a municipal worker scans a bag:

| Waste Type | Rate |
|------------|------|
| Inorganic | Rs. 20/kg charge |
| Organic | Rs. 0/kg |
| Recyclable | Citizen receives rebate |

The transaction is processed instantly through PostgreSQL RPC functions.

#### 📡 IoT Fleet & Bin Monitoring

Features:

- Ultrasonic fill-level monitoring
- Smart collection scheduling
- Overflow prevention
- Route optimization
- Municipal analytics dashboard

---

## 💡 How It Works

```text
Citizen
   │
   ▼
QR Tagged Waste Bag
   │
   ▼
Collection Vehicle Scanner
   │
   ▼
Supabase RPC Engine
   │
   ├── Deduct Fee
   ├── Add Rebate
   └── Store Transaction
   │
   ▼
Realtime WebSocket Broadcast
   │
   ▼
Mobile App Updates Instantly
```

---

## 🛠️ Tech Stack

### Frontend
- React Native
- Expo
- TypeScript
- React Navigation

### Backend
- Supabase
- PostgreSQL
- Row Level Security (RLS)
- PostgreSQL Triggers
- PostgreSQL Functions

### Realtime Layer
- Supabase Realtime
- WebSockets

### Business Logic
- PostgreSQL RPC Functions
- PL/pgSQL Stored Procedures

---

## 🗄️ Database Architecture

```text
CITIZENS (Accounts & Wallets)
├── id (UUID, Primary Key)
├── phone_number (Text, Unique)
├── full_name (Text)
└── wallet_balance (Decimal, Realtime Enabled)

QR_BAGS (Household Asset Tracking)
├── qr_code_id (Text, Primary Key)
├── citizen_id (UUID, Foreign Key)
├── bag_type
│   ├── INORGANIC
│   ├── ORGANIC
│   └── RECYCLABLE
└── status
    ├── ACTIVE
    ├── BANNED
    └── EXPIRED

WASTE_TRANSACTIONS (Collection Logs)
├── id (UUID, Primary Key)
├── citizen_id (UUID, Foreign Key)
├── qr_code_id (Text, Foreign Key)
├── weight_kg (Decimal)
├── amount_impact (Decimal)
└── created_at (Timestamp)
```

---

## ⚡ Getting Started

### Prerequisites

- Node.js v18+
- Expo CLI
- Expo Go
- Supabase Account

---

### 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/safachatta.git
cd safachatta
npm install
```

---

### 2️⃣ Configure Environment Variables

Create a `.env` file:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-publishable-anon-key
```

---

### 3️⃣ Setup Supabase Backend

Open Supabase SQL Editor and run:

- Database Schema
- Seed Data
- RPC Functions

Enable Realtime:

```sql
ALTER PUBLICATION supabase_realtime
ADD TABLE citizens,
waste_transactions,
wallet_transactions;
```

---

### 4️⃣ Run Application

```bash
npx expo start -c
```

Then:

- Scan QR with Expo Go
- Press `a` for Android Emulator
- Press `i` for iOS Simulator

---

## 🧪 Realtime Testing Workflow

### Step 1

Open the app and note wallet balance:

```text
Rs. 500.00
```

### Step 2

Run:

```sql
SELECT process_bag_scan(
'QR_HOUSE_102_INORGANIC',
5.0
);
```

### Step 3

Result:

```text
5 kg × Rs. 20
= Rs. 100 deduction
```

Balance becomes:

```text
Rs. 500.00 → Rs. 400.00
```

### Step 4

History tab updates automatically through WebSockets.

---

## 🌍 Sustainable Development Goals

### SDG 11 — Sustainable Cities & Communities

Safa Chatta contributes by:

- Reducing unmanaged waste
- Increasing recycling participation
- Improving municipal efficiency
- Encouraging citizen accountability
- Creating cleaner urban communities

---

## 🔮 Future Roadmap

- AI waste classification via camera
- Municipal analytics dashboard
- Carbon credit reward system
- GIS-based route optimization
- E-waste collection support
- Smart city integrations
- QR bag inventory management

---

## 👥 Team & Contributions

### Frontend & Mobile Engineering
- React Native UI
- Expo Navigation
- State Management
- Realtime Integrations

### Backend & Realtime Architecture
- PostgreSQL Schema Design
- Supabase RLS Policies
- Triggers
- RPC Functions
- WebSocket Subscriptions

### Civic Policy & Feasibility
- PAYT model adaptation
- Municipal workflow design
- Nepal-focused implementation strategy

---

<div align="center">

### ♻️ Pay Less. Recycle More. Build Cleaner Cities.

**Safa Chatta — Digitizing Sustainable Waste Management**

</div>
