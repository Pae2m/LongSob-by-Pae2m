# LongSob by Pae2m

แอปทำข้อสอบที่ใช้รหัสนักศึกษา 10 หลักและ PIN 4 หลัก บัญชี คลังวิชาที่นำเข้า และประวัติข้อสอบซิงก์ผ่านฐานข้อมูล D1

## ไฟล์ที่ใช้แก้ไข

- `dist/index.html` และ `dist/style.css` คือหน้าเว็บและรูปแบบการแสดงผล
- `dist/longsob-topics.js` คือสคริปต์ต้นฉบับของหน้าเว็บ รวมคลังข้อสอบ Pathology และโหมดจับคู่ภาพ
- `dist/images/` และ `dist/image-quiz/` คือภาพประกอบ
- `worker/api.mjs` คือ API สำหรับบัญชี การซิงก์ และหน้าผู้ดูแล
- `worker/dispatch.mjs` คือส่วนรับคำขอและส่งไฟล์หน้าเว็บ
- `drizzle/` คือ SQL สำหรับสร้างโครงสร้างฐานข้อมูล
- `.openai/hosting.json` คือตัวตั้งค่า ChatGPT Sites ของโปรเจกต์นี้

## สร้างไฟล์สำหรับเผยแพร่

ติดตั้ง Python 3 และ Pillow แล้วรันจากโฟลเดอร์โปรเจกต์

```sh
python3 -m pip install Pillow
python3 worker/build.py
node --input-type=module --check < dist/server/index.js
tar -cf longsob-deployment.tar .openai/hosting.json dist/server/index.js drizzle
```

`dist/server/index.js` เป็นไฟล์ที่สร้างจากต้นฉบับโดยรวมภาพเข้าไปแล้ว ควรแก้ไฟล์ต้นฉบับและสั่งสร้างใหม่

ตั้งค่า binding `DB` และรัน migration ตามลำดับบนโฮสต์ ตัวแปรลับ `PIN_SECRET` ใช้ตรวจ PIN และต้องเก็บค่าเดิมเพื่อให้บัญชีที่มีอยู่เข้าสู่ระบบได้ ส่วน `RESET_KEY` กับ `ADMIN_INITIAL_PIN` ใช้เฉพาะการเริ่มระบบหรือย้ายเวอร์ชันนี้ครั้งเดียวผ่าน endpoint ฝั่งเซิร์ฟเวอร์ โดยหลังดำเนินการแล้วจะมีบันทึกใน `site_reset` ซึ่งป้องกันการรันซ้ำ ห้ามใส่ค่าจริงลงในไฟล์ต้นฉบับ

ไฟล์ซอร์สนี้ไม่มีข้อมูลผู้ใช้ คะแนน PIN หรือตัวแปรลับของเว็บที่เผยแพร่

## แก้คลังข้อสอบจากไฟล์อ่านง่าย

ในโฟลเดอร์ `question-banks/` มีไฟล์ต่อไปนี้

| ไฟล์ | ใช้สำหรับ |
|---|---|
| `pathology.json` | ข้อสอบข้อความ 623 ข้อ หนึ่งออบเจ็กต์ต่อข้อ |
| `pathology-image-groups.json` | ข้อจับคู่ภาพ 40 ข้อ จัดเป็นกลุ่มตัวเลือกละสี่รายการ |
| `ocular-anatomy.tsv` | ข้อสอบ Ocular Anatomy 100 ข้อจาก Excel ที่ส่งมา ใช้นำเข้าผ่านหน้าเว็บ |
| `edit.py` | ตรวจและนำ JSON ของ Pathology กลับเข้าไฟล์ JavaScript |

ใน `pathology.json` ให้แก้คำถามใน `q` ตัวเลือกใน `options` เหตุผลใน `why` และเฉลยใน `answer` โดยนับจาก **0** (A = 0, B = 1, C = 2, D = 3) ควรเก็บ `id` เดิมเมื่อแก้ถ้อยคำของข้อเดิม และใช้ `id` ใหม่เมื่อเพิ่มข้อใหม่ คีย์ `chapter` และ `level` ต้องใช้ค่าที่มีในเว็บ สำหรับคำถามภาพ แต่ละรายการเป็น `[ชื่อไฟล์ภาพไม่รวมนามสกุล, ชื่อโรค, คำอธิบาย]` โดยภาพคำถามอยู่ใน `dist/image-quiz/` และใช้ชื่อสไลด์ต้นทางตามรูปแบบเดิม

เมื่อแก้ JSON เสร็จ ให้ตรวจและสร้าง Worker ใหม่จากโฟลเดอร์ราก

```sh
python3 question-banks/edit.py validate
python3 question-banks/edit.py apply
node --check dist/longsob-topics.js
python3 worker/build.py
node --input-type=module --check < dist/server/index.js
```

อย่าใช้คำสั่ง `export` หลังแก้ JSON จนกว่าจะนำการแก้เข้า JavaScript แล้ว เพราะคำสั่งนี้จะสร้าง JSON ใหม่จาก JavaScript และเขียนทับ JSON เดิม

ไฟล์ Ocular Anatomy เป็น TSV ไม่มีหัวตาราง มีคอลัมน์ **คำถาม, A, B, C, D, เฉลยเป็น A–D และคำอธิบาย** หากต้องการเพิ่มข้อในหัวข้อเดิม ให้ใช้ชื่อเดิมในคำอธิบาย เช่น `บท: Retina` หรือ `อ้างอิง: Retina · หน้า PDF 3` แล้วนำเข้าเฉพาะแถวใหม่ด้วยชื่อวิชา `Ocular Anatomy` ผ่านเมนูบนเว็บ การใส่ทั้งไฟล์ซ้ำจะเพิ่มข้อซ้ำ เพราะการนำเข้าเป็นแบบเพิ่มต่อท้าย

เมื่อส่งกลับมาอัปเดตเว็บ ให้ส่ง ZIP นี้หรือ JSON/TSV ที่แก้แล้วมาด้วย ข้อ Ocular Anatomy ที่อยู่ในบัญชีผู้ใช้งานจะเก็บในฐานข้อมูลของเว็บ ส่วน TSV ในชุดนี้มาจากไฟล์ Excel ต้นฉบับ
