import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { EntityManager } from 'typeorm';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const em = app.get(EntityManager);

  console.log('🌱 Starting Database Seeding...');

  // 1. Create Department
  const dept = (await em.save(
    em.create('Department', { name: 'علوم الحاسب (Computer Science)', order: 1 })
  )) as any;
  console.log(`✅ Created Department: ${dept.name}`);

  // 2. Create Categories
  const cat1 = (await em.save(em.create('Category', { name: 'أساسيات البرمجة', titleFirst: 'أساسيات', titleLast: 'البرمجة', order: 1 }))) as any;
  const cat2 = (await em.save(em.create('Category', { name: 'تطوير الويب', titleFirst: 'تطوير', titleLast: 'الويب', order: 2 }))) as any;
  console.log(`✅ Created Categories`);

  // 3. Create Courses
  const course1 = (await em.save(em.create('Course', {
    name: 'مقدمة في البرمجة باستخدام C++',
    description: 'كورس شامل لتعلم أساسيات البرمجة باستخدام لغة سي بلس بلس من الصفر.',
    category_id: cat1.id,
    price: 150,
    is_published: true,
    total_videos_duration: 10,
    order: 1
  }))) as any;
  const course2 = (await em.save(em.create('Course', {
    name: 'أساسيات تطوير الويب HTML & CSS',
    description: 'تعلم كيفية بناء وتصميم واجهات المواقع من البداية.',
    category_id: cat2.id,
    price: 200,
    is_published: true,
    total_videos_duration: 15,
    order: 2
  }))) as any;
  const course3 = (await em.save(em.create('Course', {
    name: 'خوارزميات وهياكل بيانات مبسطة',
    description: 'شرح مبسط لأهم الخوارزميات وهياكل البيانات.',
    category_id: cat1.id,
    price: 250,
    is_published: true,
    total_videos_duration: 20,
    order: 3
  }))) as any;
  console.log(`✅ Created Courses`);

  // 4. Create Sections for Course 1
  const sec1 = (await em.save(em.create('Section', { name: 'الباب الأول: المتغيرات وأنواع البيانات', course_id: course1.id, order: 1 }))) as any;
  const sec2 = (await em.save(em.create('Section', { name: 'الباب الثاني: الجمل الشرطية', course_id: course1.id, order: 2 }))) as any;
  const sec3 = (await em.save(em.create('Section', { name: 'الباب الثالث: الحلقات التكرارية', course_id: course1.id, order: 3 }))) as any;
  console.log(`✅ Created Sections`);

  // 5. Create Videos
  await em.save(em.create('Video', { name: 'شرح المتغيرات في C++', section_id: sec1.id, platform: 'youtube', source: 'dQw4w9WgXcQ', duration: 15, order: 1 }));
  await em.save(em.create('Video', { name: 'تطبيق عملي على الجمل الشرطية If-Else', section_id: sec2.id, platform: 'youtube', source: 'dQw4w9WgXcQ', duration: 20, order: 1 }));
  await em.save(em.create('Video', { name: 'شرح For Loop و While Loop', section_id: sec3.id, platform: 'youtube', source: 'dQw4w9WgXcQ', duration: 25, order: 1 }));
  console.log(`✅ Created Videos`);

  // 6. Create Books
  await em.save(em.create('Book', { name: 'مذكرة الباب الأول (PDF) - ملخص المتغيرات', section_id: sec1.id, source: 'https://example.com/file.pdf', order: 1 }));
  await em.save(em.create('Book', { name: 'شيت مسائل عملي على الحلقات التكرارية', section_id: sec3.id, source: 'https://example.com/file2.pdf', order: 1 }));
  console.log(`✅ Created Books`);

  // 7. Create Exams
  const exam = (await em.save(em.create('Exam', {
    name: 'امتحان منتصف الفصل الدراسي (Midterm Exam)',
    section_id: sec1.id,
    type: 'exam',
    duration: 30,
    is_published: true,
    shuffle_questions: true,
    max_attempts: 3
  }))) as any;
  console.log(`✅ Created Exam`);

  // 8. Create Partitions (Question Groups)
  const partition = (await em.save(em.create('Partition', {
    name: 'أسئلة الاختياري (MCQ)',
    exam_id: exam.id,
    order: 1
  }))) as any;
  console.log(`✅ Created Partitions`);

  // 9. Create Questions
  await em.save(em.create('Question', {
    question: 'ما هو نوع البيانات المناسب لتخزين رقم صحيح في C++؟',
    partition_id: partition.id,
    options: ['int', 'float', 'string', 'boolean'],
    answer: 0,
    order: 1
  }));
  await em.save(em.create('Question', {
    question: 'أي من الكلمات المحجوزة تستخدم لإنشاء حلقة تكرارية؟',
    partition_id: partition.id,
    options: ['if', 'for', 'switch', 'cout'],
    answer: 1,
    order: 2
  }));
  await em.save(em.create('Question', {
    question: 'ما هي وظيفة الأمر cout؟',
    partition_id: partition.id,
    options: ['إدخال بيانات', 'طباعة على الشاشة', 'تعريف متغير', 'إنهاء البرنامج'],
    answer: 1,
    order: 3
  }));
  await em.save(em.create('Question', {
    question: 'كيف يتم تعريف دالة في C++؟',
    partition_id: partition.id,
    options: ['function myFunc()', 'def myFunc()', 'void myFunc()', 'myFunc function()'],
    answer: 2,
    order: 4
  }));
  await em.save(em.create('Question', {
    question: 'أي من التالي يمثل تعليق سطر واحد في C++؟',
    partition_id: partition.id,
    options: ['# comment', '// comment', '/* comment */', '<!-- comment -->'],
    answer: 1,
    order: 5
  }));
  console.log(`✅ Created Questions`);

  // 10. Create Coupons
  await em.save(em.create('Coupon', { code: 'PROG100', discount: 100, type: 'percentage', max_uses: 100 }));
  await em.save(em.create('Coupon', { code: 'BAC2026', discount: 50, type: 'percentage', max_uses: 100 }));
  await em.save(em.create('Coupon', { code: 'STUDENT20', discount: 20, type: 'percentage', max_uses: 100 }));
  console.log(`✅ Created Coupons`);

  console.log('🎉 Seeding completed successfully!');
  await app.close();
}

bootstrap();
