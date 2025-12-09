# Database Connection Verification Guide

This guide helps you verify that your database connection is correctly configured.

## Quick Test

Run the database connection test:

```bash
cd backend
npm run db:test
```

This will:
- ✅ Check if DATABASE_URL is set
- ✅ Validate the connection string format
- ✅ Test the actual database connection
- ✅ Display database information

## Manual Verification Steps

### 1. Check if DATABASE_URL is Set

**Windows PowerShell:**
```powershell
$env:DATABASE_URL
```

**Windows Command Prompt:**
```cmd
echo %DATABASE_URL%
```

**Linux/Mac:**
```bash
echo $DATABASE_URL
```

### 2. Expected Format

The DATABASE_URL should follow this format:
```
postgresql://USERNAME:PASSWORD@HOST:PORT/DATABASE?schema=SCHEMA
```

**Example:**
```
postgresql://postgres:root@localhost:5432/medflow?schema=public
```

### 3. Set DATABASE_URL

**Option 1: Environment Variable (Temporary)**
```powershell
# Windows PowerShell
$env:DATABASE_URL="postgresql://postgres:root@localhost:5432/medflow?schema=public"
```

```bash
# Linux/Mac
export DATABASE_URL="postgresql://postgres:root@localhost:5432/medflow?schema=public"
```

**Option 2: Create .env File (Recommended)**

Create a `.env` file in the `backend` directory:
```env
DATABASE_URL="postgresql://postgres:root@localhost:5432/medflow?schema=public"
```

**Option 3: Use dotenv (if installed)**

Install dotenv:
```bash
npm install dotenv
```

Then load it in your scripts or use a package like `dotenv-cli`.

### 4. Verify PostgreSQL is Running

**Windows:**
```powershell
# Check if PostgreSQL service is running
Get-Service -Name postgresql*
```

**Linux/Mac:**
```bash
# Check if PostgreSQL is running
pg_isready

# Or check process
ps aux | grep postgres
```

### 5. Test Connection with psql

```bash
# Connect to PostgreSQL
psql -U postgres -h localhost -d medflow

# Or with full connection string
psql "postgresql://postgres:root@localhost:5432/medflow"
```

### 6. Verify Database Exists

```sql
-- Connect to PostgreSQL and run:
\l                    -- List all databases
\c medflow            -- Connect to medflow database
\dt                   -- List all tables
```

### 7. Check Prisma Connection

```bash
cd backend

# Generate Prisma Client (will fail if connection is wrong)
npm run db:generate

# Open Prisma Studio (visual database browser)
npm run db:studio
```

## Common Issues & Solutions

### ❌ "P1001: Cannot reach database server"
- **Cause:** PostgreSQL is not running or wrong host/port
- **Solution:** Start PostgreSQL service and verify host/port in DATABASE_URL

### ❌ "P1000: Authentication failed"
- **Cause:** Wrong username or password
- **Solution:** Verify credentials in DATABASE_URL

### ❌ "P1003: Database does not exist"
- **Cause:** Database name is incorrect or database doesn't exist
- **Solution:** Create the database:
  ```sql
  CREATE DATABASE medflow;
  ```

### ❌ "DATABASE_URL is not set"
- **Cause:** Environment variable not configured
- **Solution:** Set DATABASE_URL using one of the methods above

## Connection String Components

| Component | Description | Example |
|-----------|-------------|---------|
| `postgresql://` | Protocol | Always `postgresql://` |
| `postgres` | Username | Your PostgreSQL user |
| `root` | Password | Your PostgreSQL password |
| `localhost` | Host | Database server address |
| `5432` | Port | PostgreSQL default port |
| `medflow` | Database | Your database name |
| `schema=public` | Schema | Database schema (usually `public`) |

## Next Steps

Once the connection test passes:

1. **Run migrations:**
   ```bash
   npm run db:migrate
   ```

2. **Seed the database:**
   ```bash
   npm run db:seed
   ```

3. **Open Prisma Studio:**
   ```bash
   npm run db:studio
   ```

## Security Note

⚠️ **Never commit `.env` files or expose DATABASE_URL in production!**

Make sure `.env` is in your `.gitignore` file.


