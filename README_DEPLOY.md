# 🚀 دليل النشر والتشغيل على السيرفر (Production Deployment Guide)

تم تجهيز المشروع بالكامل للنشر على بيئة الإنتاج (Production) بعدة طرق لتناسب أي نوع استضافة (سيرفر VPS مثل Ubuntu، أو عبر Docker، أو منصات Cloud مثل Render و Railway).

---

## 📋 المحتويات
1. [الطريقة الأولى: النشر على سيرفر VPS (Ubuntu) باستخدام Nginx & PM2 (موصى به)](#طريقة-1-سيرفر-vps-مع-nginx--pm2)
2. [الطريقة الثانية: النشر باستخدام Docker & Docker Compose](#طريقة-2-نشر-عبر-docker)
3. [الطريقة الثالثة: النشر على منصات الاستضافة السحابية (Render / Railway)](#طريقة-3-منصات-سحابية)
4. [قائمة مراجعة الأمان والبيئة (Environment Checklist)](#قائمة-مراجعة-البيئة)

---

## طريقة 1: سيرفر VPS مع Nginx & PM2

### 1. المتطلبات الأولية على السيرفر
قم بتحديث السيرفر وتثبيت Node.js (الإصدار 20 LTS)، Nginx، و PM2:
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs nginx git
sudo npm install -g pm2
```

### 2. رفع المشروع إلى السيرفر
انسخ ملفات المشروع إلى المسار المفضل (مثلاً: `/var/www/educational-platform`):
```bash
cd /var/www
# أو عبر استنساخ Git:
git clone <YOUR_REPOSITORY_URL> educational-platform
cd educational-platform
```

### 3. إعداد ملفات البيئة (Environment Variables)
- إعداد الباك إند:
```bash
cp backend/.env.example backend/.env
nano backend/.env
```
*(قم بتعديل قيم `JWT_SECRET` ورابط الدومين `CORS_ORIGIN` وبيانات فواتيرك)*

- إعداد الفرونت إند (اختياري، إذا كنت تريد تحديد رابط API مخصص):
```bash
cp frontend/.env.example frontend/.env
nano frontend/.env
```

### 4. بناء وتشغيل المشروع تلقائياً
يمكنك تشغيل سكربت النشر الآلي بضغطة زر واحدة:
```bash
chmod +x deploy.sh
./deploy.sh
```

أو يدوياً:
```bash
# بناء الباك إند
cd backend && npm install --legacy-peer-deps && npm run build && cd ..

# بناء الفرونت إند
cd frontend && npm install --legacy-peer-deps && npm run build && cd ..

# تشغيل الباك إند عبر PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 5. إعداد Nginx
انسخ ملف الإعدادات الجاهز:
```bash
sudo cp nginx-vps.conf /etc/nginx/sites-available/educational-platform
```
قم بتعديل اسم الدومين والمسار داخل الملف:
```bash
sudo nano /etc/nginx/sites-available/educational-platform
```
ثم تفعيل الموقع:
```bash
sudo ln -s /etc/nginx/sites-available/educational-platform /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 6. تفعيل شهادة SSL مجاناً (HTTPS عبر Let's Encrypt)
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

## طريقة 2: نشر عبر Docker

إذا كان السيرفر يدعم Docker:

1. تأكد من وجود ملف `backend/.env`.
2. قم بتشغيل الحاويات:
```bash
docker compose up -d --build
```
- سيعمل الباك إند على البورت `8080` والفرونت إند على البورت `80`.
- مجلد `uploads` وقاعدة البيانات `database.sqlite` محفوظة تلقائياً في Volumes لحفظ البيانات عند إعادة التشغيل.

---

## طريقة 3: منصات سحابية (Railway / Render)

### للـ Backend (NestJS):
- **Build Command**: `npm install --legacy-peer-deps && npm run build`
- **Start Command**: `node dist/main.js`
- **Root Directory**: `backend`
- **Environment Variables**: أضف المتغيرات من `backend/.env.example`.

### للـ Frontend (React):
- **Build Command**: `npm install --legacy-peer-deps && npm run build`
- **Publish / Output Directory**: `build`
- **Root Directory**: `frontend`
- **Environment Variables**:
  - `REACT_APP_API_URL`: ضع رابط الـ Backend السحابي (مثلاً `https://api-xxx.railway.app`).
  - `DISABLE_ESLINT_PLUGIN`: `true`

---

## قائمة مراجعة البيئة (Pre-launch Checklist)

- [ ] **JWT Secrets**: تأكد من تغيير `JWT_SECRET`, `ADMIN_JWT_SECRET`, `TEACHER_JWT_SECRET` في `backend/.env` إلى نصوص معقدة وطويلة.
- [ ] **Fawaterk Keys**: تأكد من وضع مفاتيح الإنتاج الخاصة ببوابة فواتيرك (Client ID, Secret, Hash Key).
- [ ] **CORS**: تأكد من وضع رابط الدومين الرسمي في `CORS_ORIGIN` داخل `backend/.env`.
- [ ] **Uploads**: تأكد من وجود صلاحيات كتابة لمجلد `backend/uploads` على السيرفر (`chmod -R 775 backend/uploads`).
- [ ] **نسخ احتياطي**: قم بجدولة أخذ نسخة احتياطية دورية لملف `backend/database.sqlite` ومجلد `backend/uploads`.
