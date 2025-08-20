# BudgetWise Pro Backend Setup Guide

This guide will walk you through setting up the BudgetWise Pro backend API for development and production.

## 🚀 Quick Start (Docker)

The fastest way to get started is using Docker:

```bash
# Clone the repository
git clone <your-repo-url>
cd budgetwise-pro/backend

# Start all services
docker-compose up -d

# The API will be available at http://localhost:5000
# Prisma Studio will be available at http://localhost:5555
```

## 🛠️ Manual Setup

### Prerequisites

- **Node.js 18+** - [Download here](https://nodejs.org/)
- **PostgreSQL 12+** - [Download here](https://www.postgresql.org/download/)
- **Redis 6+** (optional, for caching) - [Download here](https://redis.io/download)
- **Stripe Account** - [Sign up here](https://stripe.com/)

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Configuration

```bash
# Copy environment template
cp env.example .env

# Edit .env with your configuration
nano .env
```

**Required Environment Variables:**

```bash
# Server
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://username:password@localhost:5432/budgetwise_pro?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random

# Stripe
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret_here

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password
```

### 3. Database Setup

```bash
# Create PostgreSQL database
createdb budgetwise_pro

# Run Prisma migrations
npm run db:migrate

# Generate Prisma client
npm run db:generate

# Seed database with sample data
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:5000`

## 🔧 Stripe Setup

### 1. Create Stripe Account
- Sign up at [stripe.com](https://stripe.com/)
- Complete account verification

### 2. Get API Keys
- Go to Stripe Dashboard → Developers → API Keys
- Copy your **Secret Key** and **Publishable Key**
- Add them to your `.env` file

### 3. Create Products & Prices
- Go to Stripe Dashboard → Products
- Create products for each subscription tier:
  - **Free Plan** (price: $0)
  - **Basic Plan** (price: $9.99/month)
  - **Pro Plan** (price: $19.99/month)
  - **Enterprise Plan** (price: $49.99/month)

### 4. Configure Webhooks
- Go to Stripe Dashboard → Developers → Webhooks
- Add endpoint: `https://yourdomain.com/api/webhooks/stripe`
- Select events:
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`
- Copy the webhook secret to your `.env` file

## 📧 Email Configuration

### Gmail Setup
1. Enable 2-Factor Authentication
2. Generate App Password
3. Use App Password in `SMTP_PASS`

### SendGrid Setup
```bash
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key
```

### AWS SES Setup
```bash
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=your_ses_access_key
SMTP_PASS=your_ses_secret_key
```

## 🗄️ Database Management

### Prisma Commands

```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Reset database
npm run db:reset

# Open Prisma Studio
npm run db:studio

# Seed database
npm run db:seed
```

### Database Schema

The database includes these main models:
- **Users** - Authentication and profiles
- **Budgets** - Budget categories and amounts
- **Categories** - Transaction categories
- **Transactions** - Financial transactions
- **Accounts** - Bank/financial accounts
- **Goals** - Financial goals
- **Reports** - Generated reports
- **SubscriptionPlans** - Available plans

## 🧪 Testing

### Run Tests
```bash
# All tests
npm test

# With coverage
npm run test:coverage

# Specific test file
npm test -- --grep "auth"
```

### Test Environment
Create a separate test database:
```bash
createdb budgetwise_pro_test
```

Set in `.env`:
```bash
TEST_DATABASE_URL="postgresql://username:password@localhost:5432/budgetwise_pro_test?schema=public"
```

## 🚀 Production Deployment

### Environment Variables
```bash
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://yourdomain.com
DATABASE_URL=your_production_database_url
JWT_SECRET=your_production_jwt_secret
STRIPE_SECRET_KEY=sk_live_your_live_stripe_key
```

### Security Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Use strong JWT secret
- [ ] Configure production database
- [ ] Set up SSL/TLS
- [ ] Configure firewall rules
- [ ] Set up monitoring
- [ ] Configure logging
- [ ] Set up backups

### Docker Production
```bash
# Build production image
docker build -t budgetwise-pro-backend:latest .

# Run with production environment
docker run -d \
  -p 5000:5000 \
  -e NODE_ENV=production \
  -e DATABASE_URL=your_production_db_url \
  budgetwise-pro-backend:latest
```

### PM2 (Process Manager)
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start src/server.js --name "budgetwise-pro-backend"

# Monitor
pm2 monit

# Logs
pm2 logs
```

## 📊 Monitoring & Logging

### Health Checks
- **Endpoint**: `GET /health`
- **Checks**: Database connectivity, external services
- **Response**: Status, uptime, timestamp

### Logging
- **Development**: Console logs with Morgan
- **Production**: Structured logging to files
- **Levels**: Error, Warn, Info, Debug

### Performance Monitoring
- **Response Time**: Track API performance
- **Error Rates**: Monitor application health
- **Resource Usage**: CPU, memory, database

## 🔒 Security Features

### Authentication
- JWT tokens with configurable expiration
- Password hashing with bcrypt
- Email verification
- Password reset functionality

### API Protection
- Rate limiting (100 requests per 15 minutes)
- Input validation and sanitization
- CORS configuration
- Security headers (Helmet)

### Data Protection
- User data isolation
- Subscription plan restrictions
- Secure password requirements
- Input sanitization

## 🆘 Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -h localhost -U username -d budgetwise_pro
```

#### Stripe Webhook Errors
```bash
# Check webhook signature
# Verify STRIPE_WEBHOOK_SECRET in .env
# Test webhook endpoint
curl -X POST http://localhost:5000/api/webhooks/stripe/verify
```

#### Email Not Sending
```bash
# Check SMTP configuration
# Verify app passwords for Gmail
# Check firewall/network settings
```

#### JWT Token Issues
```bash
# Verify JWT_SECRET in .env
# Check token expiration
# Verify token format
```

### Debug Mode
```bash
# Enable debug logging
DEBUG=* npm run dev

# Check Prisma queries
DEBUG=prisma:query npm run dev
```

## 📚 API Documentation

### Base URL
- **Development**: `http://localhost:5000`
- **Production**: `https://yourdomain.com`

### Authentication
All protected endpoints require a Bearer token:
```bash
Authorization: Bearer <your-jwt-token>
```

### Rate Limiting
- **Limit**: 100 requests per 15 minutes
- **Headers**: `X-RateLimit-*`

### Error Responses
```json
{
  "success": false,
  "error": "Error message",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/endpoint"
}
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

## 📞 Support

- **Issues**: Create GitHub issue
- **Documentation**: Check README files
- **API Reference**: Review route files
- **Community**: Join discussions

## 📝 Changelog

### v1.0.0
- Initial release
- Core authentication system
- Budget management API
- Stripe subscription integration
- Comprehensive security features
- Docker support
- Database seeding
- Health checks
- Rate limiting
- Input validation
