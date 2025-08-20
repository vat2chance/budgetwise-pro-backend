# BudgetWise Pro Backend API

A robust, production-ready backend API for the BudgetWise Pro financial management application. Built with Node.js, Express, Prisma, and PostgreSQL.

## 🚀 Features

### Core Functionality
- **User Authentication & Authorization** - JWT-based auth with email verification
- **Budget Management** - Full CRUD operations for budgets and categories
- **Transaction Tracking** - Income, expense, and transfer management
- **Subscription Management** - Stripe integration for premium plans
- **Financial Analytics** - Spending insights and budget vs. actual reports

### Security Features
- **JWT Authentication** - Secure token-based authentication
- **Password Hashing** - bcrypt with configurable salt rounds
- **Rate Limiting** - API request throttling
- **Input Validation** - Comprehensive request validation
- **CORS Protection** - Configurable cross-origin policies
- **Helmet Security** - HTTP security headers

### Database & ORM
- **PostgreSQL** - Robust relational database
- **Prisma ORM** - Type-safe database queries
- **Migrations** - Database schema versioning
- **Seeding** - Sample data for development

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT + bcrypt
- **Payments**: Stripe
- **Email**: Nodemailer
- **Validation**: Express-validator
- **Security**: Helmet, CORS, Rate limiting

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn
- Stripe account (for payments)
- SMTP service (for emails)

## 🚀 Quick Start

### 1. Clone and Install

```bash
cd backend
npm install
```

### 2. Environment Setup

```bash
cp env.example .env
# Edit .env with your configuration
```

### 3. Database Setup

```bash
# Create PostgreSQL database
createdb budgetwise_pro

# Run Prisma migrations
npm run db:migrate

# Generate Prisma client
npm run db:generate

# Seed database (optional)
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:5000`

## 📁 Project Structure

```
backend/
├── src/
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Data models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   └── utils/           # Utility functions
├── prisma/              # Database schema & migrations
├── config/              # Configuration files
├── logs/                # Application logs
└── tests/               # Test files
```

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-email` - Email verification
- `POST /api/auth/forgot-password` - Password reset request
- `POST /api/auth/reset-password` - Password reset
- `POST /api/auth/refresh` - Token refresh

### Budgets
- `GET /api/budgets` - List user budgets
- `GET /api/budgets/:id` - Get specific budget
- `POST /api/budgets` - Create new budget
- `PUT /api/budgets/:id` - Update budget
- `DELETE /api/budgets/:id` - Delete budget
- `POST /api/budgets/:id/duplicate` - Duplicate budget
- `GET /api/budgets/summary/overview` - Budget overview

### Subscriptions
- `GET /api/subscriptions/plans` - Available plans
- `POST /api/subscriptions/create-checkout-session` - Stripe checkout
- `POST /api/subscriptions/create-portal-session` - Customer portal
- `GET /api/subscriptions/current` - Current subscription
- `POST /api/subscriptions/cancel` - Cancel subscription
- `POST /api/subscriptions/reactivate` - Reactivate subscription
- `GET /api/subscriptions/invoices` - Invoice history

### Users
- `GET /api/users/profile` - User profile
- `PUT /api/users/profile` - Update profile
- `DELETE /api/users/account` - Delete account

## 🗄️ Database Schema

### Core Models
- **User** - User accounts and profiles
- **Budget** - Budget categories and amounts
- **Category** - Transaction categories
- **Transaction** - Financial transactions
- **Account** - Bank/financial accounts
- **Goal** - Financial goals
- **Report** - Generated reports
- **SubscriptionPlan** - Available plans

### Key Relationships
- Users have many budgets, transactions, categories
- Budgets can have multiple categories
- Transactions belong to categories and budgets
- Users have one subscription status

## 🔒 Security Features

### Authentication
- JWT tokens with configurable expiration
- Password hashing with bcrypt
- Email verification for new accounts
- Password reset functionality

### Authorization
- Role-based access control
- Subscription plan restrictions
- User data isolation

### API Protection
- Rate limiting (100 requests per 15 minutes)
- Input validation and sanitization
- CORS configuration
- Security headers (Helmet)

## 💳 Stripe Integration

### Features
- Subscription management
- Payment processing
- Customer portal
- Webhook handling
- Invoice management

### Setup
1. Create Stripe account
2. Get API keys from dashboard
3. Configure webhook endpoints
4. Set up subscription products/prices

## 📧 Email Configuration

### Supported Services
- Gmail (SMTP)
- SendGrid
- AWS SES
- Custom SMTP servers

### Email Types
- Account verification
- Password reset
- Subscription confirmations
- Financial alerts

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --grep "auth"
```

## 🚀 Deployment

### Production Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Configure production database
- [ ] Set secure JWT secret
- [ ] Configure Stripe production keys
- [ ] Set up email service
- [ ] Configure logging
- [ ] Set up monitoring
- [ ] Configure SSL/TLS

### Docker Support
```bash
# Build image
docker build -t budgetwise-pro-backend .

# Run container
docker run -p 5000:5000 budgetwise-pro-backend
```

### Environment Variables
See `env.example` for all required environment variables.

## 📊 Monitoring & Logging

### Logging
- Request/response logging
- Error tracking
- Performance metrics
- Security events

### Health Checks
- Database connectivity
- External service status
- API endpoint availability

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

## 📝 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints

## 🔄 Changelog

### v1.0.0
- Initial release
- Core authentication system
- Budget management API
- Stripe subscription integration
- Comprehensive security features
