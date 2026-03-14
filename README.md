# 🧾 Fin-Buddy AI Expense Tracker

**Fin-Buddy** คือระบบบันทึกค่าใช้จ่ายอัจฉริยะผ่าน LINE Official Account ที่ใช้ขุมพลังจาก AI (OpenAI Vision) และ n8n เพื่อช่วยให้การทำบัญชีและเก็บรวบรวมใบเสร็จเป็นเรื่องง่ายแค่เพียงปลายนิ้ว!

---

## ✨ Key Features (ความสามารถเด่น)

- **AI-Powered OCR**: สแกนข้อมูลจากรูปถ่ายใบเสร็จและสลิปธนาคารด้วยความแม่นยำสูง (รองรับภาษาไทย 100%)
- **Smart Classification**: แยกแยะประเภทเอกสารอัตโนมัติ:
  - ใบเสร็จรับเงิน
  - ใบกำกับภาษีเต็มรูป
  - ใบเสร็จ/ใบกำกับภาษีอย่างย่อ (ABB)
  - สลิปโอนเงินธนาคาร (Bank Slip)
- **Income/Expense Detection**: ตรวจสอบอัตโนมัติว่าเป็นรายการ "รายรับ" หรือ "รายจ่าย"
- **Premium LINE UI**: แสดงผลข้อมูลที่สแกนได้ผ่าน LINE Flex Message ที่ดูสวยงามและเป็นมืออาชีพ
- **Typing Indicator**: แสดงสถานะ "กำลังพิมพ์..." ขณะที่ AI กำลังประมวลผล เพื่อประสบการณ์ใช้งานที่ลื่นไหล
- **Dockerized**: พร้อมรันผ่าน Docker ง่ายและรวดเร็ว

---

## 🛠 Tech Stack

- **n8n**: Workflow Automation สำรับจัดการ Webhook และ LINE API
- **Node.js**: Worker Service สำหรับประมวลผลรูปภาพและ OCR
- **OpenAI Vision (GPT-4o)**: หัวใจสำคัญในการอ่านและวิเคราะห์รูปภาพ
- **Redis**: สำหรับจัดการคิวงาน (Queue)
- **PostgreSQL**: สำหรับระบบฐานข้อมูลหลังบ้าน

---

## 🚀 Getting Started (การติดตั้ง)

### 1. เตรียมความพร้อม
- ติดตั้ง [Docker](https://www.docker.com/) และ Docker Compose
- มีบัญชี [LINE Developers](https://developers.line.biz/) สำหรับ Messaging API
- มี API Key ของ OpenAI (หรือ OpenRouter)

### 2. ตั้งค่าไฟล์ .env
สร้างไฟล์ `.env` (ใช้ `.env.example` เป็นแนวทาง) และใส่ค่าคีย์ต่างๆ:
```env
OPENAI_API_KEY=your_key_here
LINE_CHANNEL_ACCESS_TOKEN=your_token_here
# และค่าอื่นๆ ตามความเหมาะสม
```

### 3. รันระบบ
```bash
docker-compose up -d --build
```

### 4. นำเข้า Workflow (n8n)
- เปิด n8n (ปกติคือ `http://localhost:5678`)
- เลือกเมนู **Workflow -> Import from File**
- เลือกไฟล์ `test copy.json` จากในโปรเจกต์

---

## 📁 Project Structure

- `/worker`: บริการ OCR และ Image Processing
- `/backend`: ระบบจัดการข้อมูลและ API
- `test copy.json`: ไฟล์ Workflow สำหรับ Import เข้า n8n
- `docker-compose.yml`: ไฟล์ตั้งค่า Docker สำหรับทั้งระบบ

---

## 🛡 License
MIT License

---

**Developed with ❤️ by Fin-Buddy Team**
