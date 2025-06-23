# NEU Online Judge Backend

A comprehensive online judge system backend built with NestJS for Northeastern University. This system provides a robust platform for coding competitions, practice problems, and automated code evaluation.

## 🚀 Features

### Core Functionality

- **User Management**: Registration, authentication, and user profiles
- **Problem Management**: Create, update, and organize coding problems
- **Contest System**: Timed competitions with leaderboards
- **Submission System**: Code submission and automated evaluation
- **Test Case Management**: Automated testing with custom test cases
- **Real-time Updates**: Live submission status and contest updates

### Administrative Features

- **Administrator Dashboard**: Manage contests and problems
- **Action Logging**: Comprehensive audit trail
- **User Management**: Admin controls for user accounts
- **Contest Moderation**: Add moderators and manage permissions

### Technical Features

- **Queue-based Processing**: Asynchronous submission evaluation
- **Caching System**: Redis-based caching for performance
- **Database Integration**: MongoDB with Mongoose ODM
- **WebSocket Support**: Real-time notifications
- **JWT Authentication**: Secure token-based authentication
- **Pagination**: Both cursor and offset pagination support

## 🏗️ Architecture

### Project Structure

```
src/
├── modules/           # Feature modules
│   ├── auth/         # Authentication & authorization
│   ├── users/        # User management
│   ├── problems/     # Problem management
│   ├── contests/     # Contest system
│   ├── submissions/  # Code submission handling
│   ├── test-cases/   # Test case management
│   ├── tags/         # Problem categorization
│   └── action-logs/  # Audit logging
├── schemas/          # MongoDB schemas
├── common/           # Shared DTOs and utilities
├── guards/           # Authentication guards
├── decorators/       # Custom decorators
├── filters/          # Exception filters
└── config/           # Configuration management
```

### Key Modules

#### Authentication (`/auth`)

- User registration and login
- JWT token management
- Refresh token handling
- Role-based access control

#### Problems (`/problems`)

- CRUD operations for coding problems
- Difficulty levels and categories
- Problem statement management
- Test case association

#### Contests (`/contests`)

- Contest creation and management
- Participant registration
- Time-based access control
- Leaderboard generation

#### Submissions (`/submissions`)

- Code submission processing
- Queue-based evaluation system
- Result tracking and history
- Language support

## 🛠️ Setup & Installation

### Prerequisites

- Node.js (v16 or higher)
- Yarn package manager
- MongoDB (v4.4 or higher)
- Redis (for caching and queues)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd neu-oj-backend
   ```

2. **Install dependencies**

   ```bash
   yarn install
   ```

3. **Environment Configuration**
   Create a `.env` file in the root directory:

   ```env
   # Database
   MONGODB_URI=mongodb://localhost:27017/neu-oj

   # Redis
   REDIS_HOST=localhost
   REDIS_PORT=6379

   # JWT
   JWT_SECRET=your-secret-key
   JWT_REFRESH_SECRET=your-refresh-secret
   JWT_EXPIRES_IN=1h
   JWT_REFRESH_EXPIRES_IN=7d

   # App
   PORT=3000
   NODE_ENV=development

   # Queue
   QUEUE_HOST=localhost
   QUEUE_PORT=6379
   ```

4. **Database Setup**
   Ensure MongoDB is running and accessible at the configured URI.

## 🚀 Running the Application

### Development Mode

```bash
# Start with hot reload
yarn start:dev

# Start with debug mode
yarn start:debug
```

### Production Mode

```bash
# Build the application
yarn build

# Start production server
yarn start:prod
```

### Testing

```bash
# Unit tests
yarn test

# End-to-end tests
yarn test:e2e

# Test coverage
yarn test:cov

# Watch mode
yarn test:watch
```

## 📚 API Documentation

### Authentication Endpoints

- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh JWT token

### Problem Management

- `GET /problems` - List problems with pagination
- `POST /problems` - Create new problem (Admin only)
- `GET /problems/:id` - Get problem details
- `PUT /problems/:id` - Update problem (Admin only)
- `DELETE /problems/:id` - Delete problem (Admin only)

### Contest System

- `GET /contests` - List active contests
- `POST /contests` - Create contest (Admin only)
- `GET /contests/:id` - Get contest details
- `POST /contests/:id/register` - Register for contest

### Submission System

- `POST /submissions` - Submit code solution
- `GET /submissions` - List user submissions
- `GET /submissions/:id` - Get submission details
- `POST /submissions/run` - Test code without submission

## 🗄️ Database Schema

### Collections

- **users**: User profiles and authentication data
- **problems**: Coding problems and metadata
- **contests**: Contest information and settings
- **submissions**: Code submissions and results
- **test-cases**: Input/output test cases for problems
- **tags**: Problem categorization tags
- **action-logs**: System audit trail

### Key Relationships

- Users can participate in multiple contests
- Problems belong to contests and have multiple test cases
- Submissions link users to problems with evaluation results
- Tags provide many-to-many categorization for problems

## 🔧 Development Guidelines

### Code Style

- Follow NestJS conventions and best practices
- Use TypeScript strictly with proper typing
- Implement proper error handling and validation
- Write comprehensive tests for new features

### Adding New Features

1. Create feature module in `/modules`
2. Define DTOs in `/dto` subfolder
3. Implement service logic with proper error handling
4. Add controller endpoints with validation
5. Write unit and integration tests
6. Update API documentation

### Database Operations

- Use Mongoose schemas for data modeling
- Implement proper indexes for performance
- Use transactions for data consistency
- Add migration scripts for schema changes

## 🚦 Monitoring & Logging

### Health Checks

- `GET /health` - Application health status
- Database connectivity monitoring
- Redis connection validation

### Logging

- Structured logging with Winston
- Request/response logging
- Error tracking and alerting
- Performance metrics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Review Process

- All changes require peer review
- Automated tests must pass
- Follow coding standards and conventions
- Update documentation for new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Development Team**: NEU Computer Science Department
- **Maintainers**: [List maintainer contacts]
- **Support**: [Support contact information]

## 🔗 Related Projects

- [Frontend Repository](link-to-frontend)
- [Judge Engine](link-to-judge-engine)
- [Documentation Site](link-to-docs)

---

For detailed API documentation, visit the Swagger UI at `/api/docs` when running in development mode.
