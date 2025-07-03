# NEU Online Judge Backend

A comprehensive online judge system backend built with NestJS for Northeastern University. This system provides a robust platform for coding competitions, practice problems, and automated code evaluation with queue-based processing and real-time updates.

## 🚀 Features

### Core Functionality

- **User Management**: Registration, authentication, and user profiles with JWT
- **Problem Management**: Create, update, and organize coding problems with multiple language support
- **Contest System**: Timed competitions with leaderboards and real-time tracking
- **Submission System**: Code submission with queue-based evaluation and external judge API integration
- **Test Case Management**: Automated testing with custom test cases
- **Real-time Updates**: WebSocket support for live submission status and contest updates

### Administrative Features

- **Dual-Layer Architecture**: Separate administrator and user interfaces
- **Administrator Dashboard**: Comprehensive contest and problem management
- **Action Logging**: Complete audit trail with detailed logging
- **Permission System**: Role-based access control with sharing capabilities
- **Contest Moderation**: Add moderators and manage permissions
- **Data Integrity**: Cross-module validation (e.g., prevent deleting problems used in contests)

### Advanced Technical Features

- **Queue-based Processing**: BullMQ for asynchronous submission evaluation
- **Multi-tier Caching**: Redis + in-memory caching for performance optimization
- **Multiple File Support**: Complex project structure submissions
- **External Judge API**: Integration with external code evaluation services
- **WebSocket Support**: Real-time notifications and updates
- **Pagination**: Both cursor and offset pagination support
- **Database Retry Logic**: Robust error handling and retry mechanisms

## 🏗️ Architecture

### Project Structure

```
src/
├── modules/                    # Feature modules
│   ├── auth/                  # Authentication & JWT management
│   ├── users/                 # User management
│   ├── problems/              # Public problem management
│   ├── administrator-problems/ # Admin problem management
│   ├── contests/              # Public contest system
│   ├── administrator-contests/ # Admin contest management
│   ├── submissions/           # Code submission & queue processing
│   ├── test-cases/           # Test case management
│   ├── tags/                 # Problem categorization
│   ├── action-logs/          # Audit logging & WebSocket gateway
│   ├── cache/                # Caching module
│   └── health/               # Health checks
├── schemas/                   # MongoDB schemas
│   ├── user.schema.ts
│   ├── problem.schema.ts
│   ├── contest.schema.ts
│   ├── submission.schema.ts
│   ├── test-case.schema.ts
│   ├── tag.schema.ts
│   └── action-log.schema.ts
├── common/                    # Shared DTOs and utilities
│   ├── dto/                  # Common DTOs
│   │   ├── cursor-pagination/ # Cursor-based pagination
│   │   ├── offset-pagination/ # Offset-based pagination
│   │   ├── error-detail.dto.ts
│   │   └── error.dto.ts
│   └── types/                # Common type definitions
├── config/                    # Configuration management
│   ├── app.config.ts         # App configuration
│   ├── database.config.ts    # Database configuration
│   └── queue.config.ts       # Queue configuration
├── constants/                 # Application constants
│   ├── entity.enum.constant.ts # Entity enums
│   ├── error-code.constant.ts  # Error codes
│   ├── language.constant.ts    # Programming languages
│   └── cache.constant.ts       # Cache keys and TTL
├── decorators/               # Custom decorators
│   ├── auth-optional.decorator.ts
│   ├── current-user.decorator.ts
│   ├── public.decorator.ts
│   └── validators/           # Custom validators
├── exceptions/               # Custom exceptions
├── filters/                  # Exception filters
├── guards/                   # Authentication guards
├── helpers/                  # Utility functions
└── utils/                    # Utilities
    ├── database-retry.ts     # Database retry logic
    ├── logger-factory.ts     # Logger configuration
    ├── offset-pagination.ts  # Pagination utilities
    └── password.util.ts      # Password utilities
```

### Key Modules

#### Authentication (`/auth`)

- User registration and login with JWT
- Access and refresh token management
- Role-based access control
- Password encryption and validation

#### Dual-Layer Problem Management

- **`/problems`**: Public problem access and listing
- **`/administrator-problems`**: Admin CRUD operations, test case management
- Multiple programming language support
- Template system for multiple file submissions
- Cross-module validation for data integrity

#### Dual-Layer Contest Management

- **`/contests`**: Public contest participation and viewing
- **`/administrator-contests`**: Admin contest management, leaderboards
- Real-time participant tracking
- Moderator and sharing system
- Advanced leaderboard with submission analytics

#### Submission System (`/submissions`)

- Queue-based code evaluation with BullMQ
- External judge API integration
- Multiple file submission support
- Real-time status updates via WebSocket
- Comprehensive submission history and analytics

#### Action Logs (`/action-logs`)

- WebSocket gateway for real-time updates
- Comprehensive audit trail
- System activity monitoring

## 🛠️ Tech Stack

### Backend Framework

- **NestJS** - Node.js framework with TypeScript
- **TypeScript** - Type-safe JavaScript
- **Socket.io** - Real-time WebSocket communication

### Database & Caching

- **MongoDB** - Primary database with Mongoose ODM
- **Redis** - Caching and queue management
- **BullMQ** - Queue processing system

### Authentication & Security

- **JWT** - JSON Web Tokens for authentication
- **bcrypt** - Password hashing
- **Helmet** - Security headers

### Development & Testing

- **Jest** - Testing framework
- **ESLint + Prettier** - Code formatting and linting
- **Pino** - High-performance logging

## 🚀 Installation & Setup

### Prerequisites

- **Node.js** (v16 or higher)
- **Yarn** (v4.9.2 or higher)
- **MongoDB** (v4.4 or higher)
- **Redis** (v6 or higher)

### Installation

1. **Clone and install dependencies**

   ```bash
   git clone <repository-url>
   cd neu-oj-backend
   yarn install
   ```

2. **Environment Configuration**
   Create `.env` file:

   ```env
   # Database
   MONGODB_URI=mongodb://localhost:27017/neu-oj

   # Redis
   REDIS_URL=redis://localhost:6379

   # JWT Authentication
   JWT_SECRET=your-jwt-secret-key
   JWT_REFRESH_SECRET=your-refresh-secret-key
   JWT_EXPIRES_IN=1h
   JWT_REFRESH_EXPIRES_IN=7d

   # External Judge API
   JUDGE_API_URL=https://your-judge-api.com
   JUDGE_AUTH_TOKEN=your-judge-auth-token

   # Application
   PORT=3000
   NODE_ENV=development
   APP_DEBUG=true
   APP_LOG_LEVEL=info
   APP_CORS_ORIGIN=*
   ```

3. **Start services**

   ```bash
   # Development with hot reload
   yarn start:dev

   # Development with debug
   yarn start:debug

   # Production build
   yarn build
   yarn start:prod
   ```

## 📚 API Architecture

### Authentication Endpoints

- `POST /auth/register` - User registration
- `POST /auth/login` - User authentication
- `POST /auth/refresh` - Token refresh

### User Problem Management

- `GET /problems` - List public problems
- `GET /problems/:slug` - Get problem details

### Admin Problem Management

- `POST /administrator/problems` - Create problem
- `PUT /administrator/problems/:id` - Update problem
- `DELETE /administrator/problems/:id` - Delete problem (with contest validation)
- `POST /administrator/problems/:id/test-cases` - Manage test cases

### Contest System

- `GET /contests` - List public contests
- `GET /administrator/contests` - Admin contest management
- `POST /administrator/contests/:slug/problems` - Add problems to contest
- `GET /administrator/contests/:slug/leaderboard` - Real-time leaderboard

### Submission System

- `POST /submissions` - Submit solution
- `POST /submissions/run` - Test code without submission
- `GET /submissions` - List user submissions

## 🗄️ Database Schema

### Core Collections

- **users**: User profiles, authentication, and roles
- **problems**: Problem statements, constraints, and configurations
- **contests**: Contest settings, participants, and moderators
- **submissions**: Code submissions with evaluation results
- **test-cases**: Input/output test cases for problems
- **tags**: Problem categorization system
- **action-logs**: System audit trail and activity logs

### Key Relationships

- Problems can be shared across multiple contests
- Users can participate in contests and submit solutions
- Submissions link users to specific problems within contests
- Test cases validate submissions with expected outputs
- Action logs track all system activities

## 🔧 Development

### Available Scripts

```bash
yarn start:dev      # Development with hot reload
yarn start:debug    # Development with debug mode
yarn build          # Production build
yarn start:prod     # Production server
yarn test           # Unit tests
yarn test:e2e       # End-to-end tests
yarn test:cov       # Test coverage
yarn lint           # Code linting
yarn format         # Code formatting
```

### Adding New Features

1. **Create Module Structure**

   ```bash
   # Generate new module
   nest g module modules/feature-name
   nest g controller modules/feature-name
   nest g service modules/feature-name
   ```

2. **Define DTOs and Schemas**

   - Create request/response DTOs in `/dto`
   - Define MongoDB schema in `/schemas`
   - Add validation and transformation rules

3. **Implement Business Logic**

   - Service layer with proper error handling
   - Database operations with retry logic
   - Integration with external services

4. **Testing and Documentation**
   - Unit tests for services
   - Integration tests for controllers
   - Update API documentation

## 🚦 Monitoring & Health

### Health Checks

- `GET /health` - Application health status
- Database connectivity monitoring
- Redis connection validation
- External service health checks

### Logging and Monitoring

- Structured logging with Pino
- Request/response logging
- Error tracking and alerting
- Performance metrics
- Queue monitoring

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Role-based Access Control**: Granular permissions system
- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: API rate limiting and abuse prevention
- **Security Headers**: Helmet.js security headers
- **CORS Configuration**: Configurable cross-origin requests

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow NestJS best practices and conventions
- Use TypeScript strictly with proper typing
- Implement comprehensive error handling
- Write tests for new features
- Update documentation for API changes

## 📄 License

This project is licensed under the [UNLICENSED](LICENSE) - Private use only.

## 🏫 Project Information

**Institution**: Northeastern University  
**Department**: Computer Science  
**Project Type**: Online Judge System Backend

---

_For detailed API documentation, visit the Swagger UI at `/api/docs` when running in development mode._
