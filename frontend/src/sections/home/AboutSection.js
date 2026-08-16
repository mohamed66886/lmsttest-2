import React from "react";
import { Icon } from "@iconify/react";
import { motion } from "framer-motion";

import bgtop from "../../assets/bg-top.png";

// ألوان وتنسيقات البطاقات للوضع الفاتح والوضع المظلم بدون شادو وبدون بوردر
const programmingBenefits = [
    {
        title: "وفر وقتك وروق مزاجك",
        icon: "mdi:code-tags", 
        bgColor: "bg-[#fcf5c7] dark:bg-[#2b240f]",
        textColor: "text-gray-900 dark:text-yellow-100",
        badgeBg: "bg-white dark:bg-[#1a1608]",
        iconColor: "text-gray-700 dark:text-yellow-400",
    },
    {
        title: "أتفرج كتير زي ما تحب",
        icon: "mdi:monitor-play",
        bgColor: "bg-[#fd8489] dark:bg-[#381418]",
        textColor: "text-gray-900 dark:text-rose-100",
        badgeBg: "bg-white dark:bg-[#220b0e]",
        iconColor: "text-gray-700 dark:text-rose-400",
    },
    {
        title: "إمتحانات بشكل مستمر",
        icon: "mdi:clipboard-check-outline",
        bgColor: "bg-[#c1f0d9] dark:bg-[#0c2b1d]",
        textColor: "text-gray-900 dark:text-emerald-100",
        badgeBg: "bg-white dark:bg-[#071b12]",
        iconColor: "text-gray-700 dark:text-emerald-400",
    },
];

const AboutSection = () => {
    return (
        // استخدام dir="rtl" لضمان توافق التصميم مع اللغة العربية
        <div dir="rtl" className="w-full overflow-hidden transition-colors duration-300">
            
            {/* القسم الأول - المقدمة */}
            <section className="relative text-center py-16 px-4 bg-white dark:bg-[#080c14] transition-colors duration-300">
                <div className="pointer-events-none absolute inset-x-0 top-0 opacity-20 dark:opacity-5">
                    <img src={bgtop} alt="" className="w-full dark:invert" />
                </div>
                
                <div className="container mx-auto relative z-10">
                    <motion.h2 
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        className="text-2xl md:text-4xl font-bold text-gray-900 dark:text-white mb-4"
                    >
                        جاهز تكمل تفوقك في البرمجة؟
                    </motion.h2>
                    <motion.p 
                        initial={{ opacity: 0, y: 25 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
                        className="text-base md:text-lg text-gray-800 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed"
                    >
                        يلا انضم لينا دلوقتي وابدأ رحلة تعليمية مختلفة فيها الشرح المبسط والتطبيق العملي. هنا مش هتتعلم البرمجة وبس، 
                        <br /> دي كمان هتفهمها وتطبقها بكل سهولة!
                    </motion.p>
                </div>
            </section>

            {/* القسم الثاني - ليه تشترك معانا (البطاقات) */}
            <section className="py-16 bg-[#f9fafb] dark:bg-[#111827] w-full transition-colors duration-300">
                <div className="container mx-auto px-4">
                    <motion.h2 
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className="text-2xl md:text-3xl font-bold text-center text-gray-900 dark:text-white mb-12"
                    >
                        ليه تشترك معانا؟
                    </motion.h2>

                    {/* حاوية البطاقات */}
                    <div className="flex flex-col lg:flex-row justify-center items-center gap-6 xl:gap-8">
                        {programmingBenefits.map((benefit, index) => (
                            <motion.div
                                key={benefit.title}
                                initial={{ 
                                    opacity: 0, 
                                    y: 50,
                                    scale: 0.88
                                }}
                                whileInView={{ 
                                    opacity: 1, 
                                    y: 0, 
                                    scale: 1 
                                }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ 
                                    type: "spring",
                                    stiffness: 110,
                                    damping: 14,
                                    delay: index * 0.18
                                }}
                                whileHover={{ 
                                    y: -10, 
                                    scale: 1.04,
                                    transition: { duration: 0.25, ease: "easeOut" }
                                }}
                                whileTap={{ scale: 0.97 }}
                                className={`relative flex items-center justify-start w-full md:w-[350px] lg:w-[380px] h-[120px] rounded-[60px] pr-8 ${benefit.bgColor} cursor-pointer transition-colors duration-300`}
                            >
                                {/* النص */}
                                <h3 className={`text-lg md:text-xl font-bold ${benefit.textColor} w-2/3 select-none`}>
                                    {benefit.title}
                                </h3>
                                
                                {/* الدائرة التي تحتوي على الأيقونة */}
                                <motion.div 
                                    whileHover={{ rotate: [0, -15, 15, -5, 0], scale: 1.12 }}
                                    transition={{ duration: 0.5 }}
                                    className={`absolute left-2 top-1/2 -translate-y-1/2 w-[104px] h-[104px] ${benefit.badgeBg} rounded-full flex justify-center items-center transition-colors duration-300`}
                                >
                                    <Icon icon={benefit.icon} className={`text-5xl ${benefit.iconColor}`} />
                                </motion.div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AboutSection;