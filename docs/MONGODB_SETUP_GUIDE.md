# MongoDB Setup - Beginner's Step-by-Step Guide

## 🎯 What We're Doing

We're setting up MongoDB database on your Oracle Cloud server (Node 1) so both your servers can share the same database.

---

## 📋 Prerequisites

- **PuTTY** (for Windows) or **Terminal** (for Mac/Linux) to SSH into your servers
- Your SSH private key file (`node2-ssh-key.key` or similar)

---

# PART 1: Connect to Node 1

## Step 1.1: Open Command Prompt (Windows) or Terminal (Mac)

**Windows:**

1. Press `Windows + R`
2. Type `cmd` and press Enter

**Or use PowerShell:**

1. Press `Windows + X`
2. Click "Windows PowerShell"

---

## Step 1.2: SSH into Node 1

Type this command (replace the path to your key if different):

```powershell
ssh -i "d:\HR-Application\node2-ssh-key.key" ubuntu@80.225.254.249
```

**What you'll see:**

```
The authenticity of host '80.225.254.249' can't be established.
Are you sure you want to continue connecting (yes/no)?
```

**Type:** `yes` and press Enter

You should now see something like:

```
ubuntu@instance-name:~$
```

✅ **You're now inside Node 1!**

---

# PART 2: Install MongoDB on Node 1

Copy and paste these commands **one by one** (press Enter after each):

## Step 2.1: Add MongoDB Repository Key

```bash
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor
```

**What you'll see:** Nothing (that's okay, it means success!)

---

## Step 2.2: Add MongoDB Repository

```bash
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
```

**What you'll see:** The same line printed back to you.

---

## Step 2.3: Update Package List & Install MongoDB

```bash
sudo apt update && sudo apt install -y mongodb-org
```

**What you'll see:** Lots of text scrolling. Wait until it finishes (about 1-2 minutes).

---

## Step 2.4: Start MongoDB Service

```bash
sudo systemctl start mongod
```

**What you'll see:** Nothing (that's okay!)

Now enable it to start on boot:

```bash
sudo systemctl enable mongod
```

**What you'll see:** A message about "Created symlink..."

---

## Step 2.5: Check MongoDB is Running

```bash
sudo systemctl status mongod
```

**What you should see:**

```
● mongod.service - MongoDB Database Server
     Loaded: loaded
     Active: active (running)   <-- THIS IS GOOD!
```

Press `q` to exit this screen.

---

# PART 3: Configure MongoDB for Remote Access

## Step 3.1: Edit MongoDB Config File

```bash
sudo nano /etc/mongod.conf
```

**What you'll see:** A text editor opens with the config file.

---

## Step 3.2: Find and Change bindIp

1. Use **Arrow Keys** to scroll down
2. Find this line:
   ```
   bindIp: 127.0.0.1
   ```
3. Change it to:
   ```
   bindIp: 0.0.0.0
   ```

**How to edit:**

- Use arrow keys to move cursor
- Delete `127.0.0.1` using Backspace
- Type `0.0.0.0`

---

## Step 3.3: Save and Exit nano

1. Press `Ctrl + X` (to exit)
2. Press `Y` (to save)
3. Press `Enter` (to confirm filename)

---

## Step 3.4: Restart MongoDB

```bash
sudo systemctl restart mongod
```

---

## Step 3.5: Open Firewall Port

```bash
sudo iptables -I INPUT -p tcp --dport 27017 -j ACCEPT
```

---

# PART 4: Copy Data from Atlas to Local MongoDB

## Step 4.1: Export Data from Atlas

```bash
mongodump --uri="mongodb+srv://<USERNAME>:<PASSWORD>@<YOUR-CLUSTER>.mongodb.net/hr_management" --out=/tmp/atlas_backup
```

> **Note:** Replace `<USERNAME>`, `<PASSWORD>`, and `<YOUR-CLUSTER>` with your actual MongoDB Atlas credentials.

````

**What you'll see:** Progress messages about collections being exported.

---

## Step 4.2: Import Data to Local MongoDB

```bash
mongorestore --db hr_management /tmp/atlas_backup/hr_management
````

**What you'll see:** Progress messages about documents being restored.

---

## Step 4.3: Verify Data was Copied

```bash
mongosh
```

This opens MongoDB shell. Then type:

```javascript
use hr_management
show collections
```

**What you should see:** A list of collections like:

```
appraisalhierarchies
branches
employees
institutes
...
```

Type `exit` to leave MongoDB shell.

---

# PART 5: Update Node 1's .env File

## Step 5.1: Go to the Server Folder

```bash
cd ~/HR-Application/server
```

---

## Step 5.2: Backup Current .env

```bash
cp .env .env.backup
```

---

## Step 5.3: Edit .env File

```bash
nano .env
```

---

## Step 5.4: Change the MONGODB_URI Line

Find this line:

```
MONGODB_URI=mongodb+srv://<USERNAME>:<PASSWORD>@<YOUR-CLUSTER>.mongodb.net/hr_management
```

Change it to:

```
MONGODB_URI=mongodb://localhost:27017/hr_management
```

**Keep all other lines the same!**

---

## Step 5.5: Save and Exit

1. Press `Ctrl + X`
2. Press `Y`
3. Press `Enter`

---

## Step 5.6: Restart the API Server

```bash
pm2 restart hr-api
```

---

## Step 5.7: Check if it's Working

```bash
pm2 logs hr-api --lines 10
```

**What you should see:** No errors, just normal startup messages.

Press `Ctrl + C` to stop viewing logs.

---

## Step 5.8: Get Node 1's Private IP (IMPORTANT - Save This!)

```bash
ip addr show | grep "inet 10\."
```

**What you'll see something like:**

```
inet 10.0.0.123/24 brd 10.0.0.255 scope global...
```

📝 **Write down the number after `inet`** (e.g., `10.0.0.123`)
You'll need this for Node 2!

---

## Step 5.9: Exit Node 1

```bash
exit
```

---

# PART 6: Configure Node 2

## Step 6.1: SSH into Node 2

```powershell
ssh -i "d:\HR-Application\node2-ssh-key.key" ubuntu@80.225.207.71
```

---

## Step 6.2: Go to Server Folder

```bash
cd ~/HR-Application/server
```

---

## Step 6.3: Edit .env File

```bash
nano .env
```

---

## Step 6.4: Change MONGODB_URI

Replace `10.0.0.XXX` with the private IP you noted from Step 5.8:

```
MONGODB_URI=mongodb://10.0.0.XXX:27017/hr_management
```

For example, if Node 1's private IP was `10.0.0.123`:

```
MONGODB_URI=mongodb://10.0.0.123:27017/hr_management
```

---

## Step 6.5: Save and Exit

1. Press `Ctrl + X`
2. Press `Y`
3. Press `Enter`

---

## Step 6.6: Restart the API Server

```bash
pm2 restart hr-api
```

---

## Step 6.7: Test the Connection

```bash
curl http://localhost:5000/api/institutes
```

**What you should see:** JSON data with institutes!

---

## Step 6.8: Exit Node 2

```bash
exit
```

---

# ✅ SUCCESS!

Both nodes are now using the local MongoDB on Node 1!

**Tell me when you've completed these steps, and I'll verify everything is working!**
