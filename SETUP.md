# QueenAlba – Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL 14+

## 1. Database Setup

Create a PostgreSQL database:
```sql
CREATE DATABASE queenalba;
```

Edit `backend/.env` with your DB credentials.

## 2. Install Dependencies

```bash
# From the root
npm install
npm run install:all
```

## 3. Push Database Schema & Seed

```bash
npm run db:push   # creates all tables
npm run db:seed   # creates admin user + default configs
```

Admin credentials:
- Phone: `01000000000`
- Password: `admin1234`

## 4. Run Development Servers

```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000

---

## Architecture

```
queenalba/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── seed.ts           # Seed data
│   └── src/
│       ├── index.ts          # Express entry point
│       ├── lib/prisma.ts
│       ├── middleware/
│       │   ├── auth.ts       # JWT auth middleware
│       │   └── upload.ts     # Multer file upload
│       └── routes/
│           ├── auth.ts       # /api/auth/*
│           ├── jobs.ts       # /api/jobs/*
│           ├── credits.ts    # /api/credits/*
│           ├── banners.ts    # /api/banners/*
│           └── admin.ts      # /api/admin/*
└── frontend/
    └── src/
        ├── App.tsx            # Router
        ├── contexts/
        │   └── AuthContext.tsx
        ├── components/
        │   ├── Layout.tsx
        │   └── StatusBadge.tsx
        └── pages/
            ├── Home.tsx
            ├── Login.tsx
            ├── RegisterChoice.tsx
            ├── RegisterUser.tsx
            ├── RegisterBusiness.tsx  # 3-step wizard
            ├── JobList.tsx
            ├── JobDetail.tsx
            ├── business/
            │   ├── Dashboard.tsx
            │   ├── JobForm.tsx
            │   └── BannerForm.tsx
            ├── user/
            │   └── MyApplications.tsx
            └── admin/
                ├── AdminLayout.tsx
                ├── AdminDashboard.tsx
                ├── AdminJobs.tsx
                ├── AdminBanners.tsx
                ├── AdminUsers.tsx
                ├── AdminRecharge.tsx
                └── AdminConfig.tsx
```

## API Reference

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/register/user | General user signup |
| POST | /api/auth/register/business | Business user signup |
| POST | /api/auth/login | Login |
| GET  | /api/auth/me | Get current user |

### Jobs
| Method | Path | Description |
|--------|------|-------------|
| GET  | /api/jobs | List approved jobs (public) |
| GET  | /api/jobs/:id | Job detail (public) |
| POST | /api/jobs | Create job (business) |
| PATCH | /api/jobs/:id | Edit job (business) |
| GET  | /api/jobs/my/posts | My job posts (business) |
| POST | /api/jobs/:id/jump | Jump job to top (business) |
| POST | /api/jobs/:id/apply | Apply to job (user) |
| GET  | /api/jobs/my/applications | My applications (user) |

### Credits
| Method | Path | Description |
|--------|------|-------------|
| GET  | /api/credits/balance | Credit balance |
| GET  | /api/credits/logs | Credit history |
| POST | /api/credits/recharge | Request recharge (business) |
| GET  | /api/credits/recharge | My recharge requests |

### Banners
| Method | Path | Description |
|--------|------|-------------|
| GET  | /api/banners | Public approved banners |
| GET  | /api/banners/my | My banners (business) |
| POST | /api/banners | Submit banner (business) |

### Admin
| Method | Path | Description |
|--------|------|-------------|
| GET/PATCH | /api/admin/jobs | List / approve/reject jobs |
| GET/PATCH | /api/admin/banners | List / approve/reject banners |
| GET/PATCH | /api/admin/users | List / toggle user active |
| GET/PATCH | /api/admin/recharge-requests | Manage recharge requests |
| POST | /api/admin/credits/adjust | Manual credit adjustment |
| GET/PATCH | /api/admin/config | System config (referral rewards, costs) |

## Core Logic

### Job Status Flow
```
DRAFT → SUBMITTED → PENDING → APPROVED
                  ↘ REJECTED (editable → re-submit)
```

### Jump Feature
1. Business user clicks "Jump" on an APPROVED job
2. System checks credit balance ≥ `jump_credit_cost` config
3. Deducts credits atomically
4. Sets `jumpedAt = NOW()`
5. Job listing sorts by `jumpedAt DESC` (jumped jobs appear first)

### Credit System
- Credits stored in `CreditBalance` table
- Every change logged in `CreditLog` (RECHARGE, JUMP, BANNER, REFUND, ADMIN_ADJUST, REFERRAL)
- Recharge: user requests → admin manually approves → credits added
- Banner rejection auto-refunds credits

### Banner Approval
1. Business submits banner + pays credits immediately
2. Admin approves → banner goes live
3. Admin rejects → credits refunded atomically via DB transaction
