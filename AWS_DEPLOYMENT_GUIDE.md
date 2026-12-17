# Movie Magic 3D — AWS Deployment Guide (EC2, DynamoDB, SNS, IAM, Gunicorn, Nginx)

This guide deploys **Movie Magic 3D** to Amazon EC2 using **IAM Instance Roles** (zero hardcoded AWS keys), **Amazon DynamoDB** for persistence, **Amazon SNS** for booking confirmations, **Gunicorn** for Python WSGI serving, and **Nginx** for reverse proxy + React/Three.js static asset delivery.

## 1. Create the IAM Role for EC2
1. Open **AWS IAM -> Policies -> Create policy** and paste [`deploy/iam-policy.json`](deploy/iam-policy.json).
2. Name the policy `MovieMagic3DRuntimePolicy`.
3. Create an **IAM Role** for **EC2** (`MovieMagic3DEC2Role`) and attach `MovieMagic3DRuntimePolicy`.
4. Attach `MovieMagic3DEC2Role` to your EC2 instance. Boto3 will automatically obtain short-lived credentials from the EC2 Instance Metadata Service (IMDSv2).

## 2. Create Amazon SNS Topic
1. Open **Amazon SNS -> Topics -> Create topic** (`Standard`), named `MovieMagicBookings`.
2. Copy the Topic ARN (e.g. `arn:aws:sns:ap-south-1:123456789012:MovieMagicBookings`).
3. Add email or SMS subscriptions to the topic and confirm them.

## 3. Provision DynamoDB Tables
On the EC2 instance (or any machine with an AWS CLI profile):
```bash
export AWS_REGION=ap-south-1
python deploy/dynamodb-setup.py
```
This creates:
- `MovieMagic_Users` (PK: `email`)
- `MovieMagic_Movies` (PK: `id`)
- `MovieMagic_Theatres` (PK: `id`)
- `MovieMagic_Shows` (PK: `showKey`)
- `MovieMagic_Bookings` (PK: `bookingId`)

## 4. Build Frontend & Install Backend on EC2
```bash
sudo mkdir -p /var/www/movie-magic
sudo chown -R $USER:$USER /var/www/movie-magic
# Copy repository into /var/www/movie-magic

cd /var/www/movie-magic/frontend
npm install
npm run build

cd /var/www/movie-magic
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## 5. Configure Gunicorn (Systemd) & Nginx
1. Edit [`deploy/movie-magic.service`](deploy/movie-magic.service) with your `SNS_TOPIC_ARN`, `AWS_REGION`, and a strong `FLASK_SECRET_KEY`.
2. Enable and start Gunicorn:
   ```bash
   sudo cp deploy/movie-magic.service /etc/systemd/system/movie-magic.service
   sudo systemctl daemon-reload
   sudo systemctl enable --now movie-magic
   ```
3. Configure Nginx:
   ```bash
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/movie-magic
   sudo ln -sf /etc/nginx/sites-available/movie-magic /etc/nginx/sites-enabled/movie-magic
   sudo nginx -t && sudo systemctl reload nginx
   ```

## 6. Local Development Mode (No AWS Required)
Without AWS credentials or `STORAGE_MODE=dynamodb`, the Flask backend automatically runs in **SQLite local development mode** (`movie_magic_3d.db`) with pre-seeded movies, theatres, and atomic seat locking, and simulates SNS notifications cleanly.
