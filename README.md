# CodeJudge – Online Coding Judge Platform

CodeJudge is an online coding judge platform that allows users to solve programming problems, write code in different programming languages, and test their solutions against predefined test cases.

The platform is built using ASP.NET Core Web API for the backend and HTML, CSS, and JavaScript for the frontend.

## Features

- **User Authentication:** User registration and login using password hashing and JWT authentication.
- **Role-Based Access Control:** Separate access permissions for users and administrators.
- **Problem Management:** Browse and view programming problems.
- **Multiple Programming Languages:** Write solutions in C++, C, Python, and JavaScript/Java (depending on configured Judge0 support).
- **Code Execution:** Execute submitted code using the Judge0 API.
- **Test Case Evaluation:** Run code against test cases and check the output.
- **Hints:** Access hints to help solve programming problems.
- **Admin Panel:** Manage problems and platform content.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- C#
- ASP.NET Core Web API
- Entity Framework Core
- JWT Authentication
- BCrypt Password Hashing

### Database
- Microsoft SQL Server

### External API
- Judge0 API – For code compilation and execution.

### Development Tools
- Visual Studio Code
- Git and GitHub
- Docker
- Beekeeper Studio

## Project Structure

```text
CodeJudge/
│
├── Myapi/
│   ├── Controller/
│   ├── DTOs/
│   ├── Data/
│   ├── Interface/
│   ├── Migrations/
│   ├── Models/
│   ├── Services/
│   ├── Program.cs
│   └── Myapi.csproj
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   ├── problems.html
│   ├── problem-details.html
│   ├── topics.html
│   └── admin.html
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- .NET SDK
- Microsoft SQL Server
- Docker (if running SQL Server in a container)
- Visual Studio Code
- A web browser

### 1. Clone the Repository

```bash
git clone https://github.com/tabassumkashfia/CodeJudge.git
```

Navigate into the project:

```bash
cd CodeJudge
```

### 2. Configure the Backend

Navigate to the backend directory:

```bash
cd Myapi
```

Configure your database connection string and JWT settings using .NET User Secrets or environment variables.

Do not publish real database passwords or JWT signing keys.

Initialize User Secrets if they have not already been initialized:

```bash
dotnet user-secrets init
```

Set your database connection string:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "YOUR_CONNECTION_STRING"
```

Set your JWT key:

```bash
dotnet user-secrets set "Jwt:Key" "YOUR_SECRET_KEY"
```

### 3. Restore Dependencies

```bash
dotnet restore
```

### 4. Run the Backend

```bash
dotnet run
```

The API runs at the configured local address. The current development API address is:

```text
http://localhost:5245/api
```

### 5. Run the Frontend

Open the `frontend` folder in VS Code.

You can use the Live Server extension to launch the frontend in your browser.

Make sure the API base URL in `config.js` points to your running backend.

## Authentication and Security

- Passwords are hashed before being stored.
- JWT tokens are used for authenticated API requests.
- Role-based authorization protects restricted operations.
- Database credentials and signing keys should be stored outside the source code.

## Future Improvements

- Add more programming problems and test cases.
- Improve the code editor experience.
- Add submission history and user statistics.
- Introduce leaderboards and coding contests.
- Improve the admin dashboard.
- Add email verification and password recovery.

## Author

**Kashfia Tabassum**

GitHub: [@tabassumkashfia](https://github.com/tabassumkashfia)

---

*CodeJudge – Practice, Compile, and Improve.*

