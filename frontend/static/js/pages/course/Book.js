import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import LoadingIcon from "../../components/ui/LoadingIcon";
import auth from "../../services/authServices";
import http from "../../services/httpServices";
import { isObjectEmpty } from "../../utils/objects";
import { bookSource } from "../../services/contentServices";
import Button from "../../components/ui/Button";
import SectionableHeaderTitle from "../../components/ui/SectionableHeaderTitle";
import CenterIcon from "../../components/ui/CenterIcon";

const Book = () => {
    const { id, section_id, book_id } = useParams();
    const [book, setBook] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isForbidden, setIsForbidden] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const user = auth.getUser() || {};

    const getBook = async () => {
        setIsLoading(true);
        setIsForbidden(false);
        const token = auth.getToken();
        const config = auth.getAuthConfig(token);
        try {
            const { data: response } = await http.get(
                `/api/sellables/course/${id}/sections/${section_id}/sectionables/${book_id}`,
                config
            );
            setBook(response);
        } catch (error) {
            if (error?.response?.status === 403) {
                setIsForbidden(true);
                setErrorMessage(error.response.data?.message || "يجب الاشتراك في الكورس أولاً لمشاهدة هذا الملف");
            } else {
                setErrorMessage("تعذر تحميل الملف المطلوب");
            }
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        getBook();

        // Anti-download & anti-print hotkey listener
        const handleKeyDown = (e) => {
            if (
                (e.ctrlKey || e.metaKey) &&
                (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P" || e.key === "u" || e.key === "U")
            ) {
                e.preventDefault();
            }
            if (e.key === "F12") {
                e.preventDefault();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, section_id, book_id]);

    const pdfUrl = !isObjectEmpty(book) && book.sectionable
        ? `${bookSource(book.sectionable.source)}#toolbar=0&navpanes=0&scrollbar=0`
        : "";

    return (
        <div onContextMenu={(e) => e.preventDefault()} className="select-none">
            <div className="w-full max-w-5xl mx-auto rounded-2xl shadow-large overflow-hidden border border-secondary-container smooth clr-text-primary -mt-20 relative z-30 bg-primary-container">
                <SectionableHeaderTitle sectionable_id={book_id} />

                {isLoading ? (
                    <div className="py-20 flex flex-col space-y-4 flex-center-both font-h2">
                        <span className="flex-center-both font-big text-yellow-400">
                            <LoadingIcon />
                        </span>
                        <span>يتم الآن تأمين وتحميل الملف ...</span>
                    </div>
                ) : isForbidden ? (
                    <div className="p-8 sm:p-12 text-center space-y-6">
                        <div className="w-20 h-20 mx-auto rounded-full bg-rose-500/10 text-rose-500 flex-center-both text-4xl">
                            <CenterIcon icon="ph:lock-key-duotone" />
                        </div>
                        <div className="space-y-2">
                            <div className="text-2xl font-w-bold text-rose-500">
                                المحتوى محمي ومشفر للمشتركين فقط
                            </div>
                            <div className="text-stone-400 max-w-md mx-auto">
                                {errorMessage}
                            </div>
                        </div>
                        <div className="pt-4 flex justify-center gap-4">
                            <Link to={`/course/${id}`}>
                                <Button className="bg-yellow-500 hover:bg-yellow-400 text-stone-900 font-w-bold px-6 py-2.5 rounded-xl shadow-lg">
                                    الذهاب للاشتراك في الكورس
                                </Button>
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="p-4 sm:p-6 space-y-4">
                        {/* Security Notice Header */}
                        <div className="flex items-center justify-between bg-stone-100 dark:bg-stone-800/80 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700/60 text-xs sm:text-sm">
                            <div className="flex items-center space-x-2 space-x-reverse text-emerald-600 dark:text-emerald-400 font-w-bold">
                                <span>🔒</span>
                                <span>عرض آمن ومحمي داخل المنصة</span>
                            </div>
                            <div className="text-stone-500 dark:text-stone-400">
                                الطالب: <span className="font-w-bold text-yellow-500">{user.full_name || "طالب الأكاديمية"}</span>
                            </div>
                        </div>

                        {/* Protected PDF Viewer Box */}
                        <div className="relative w-full h-[75vh] min-h-[600px] rounded-xl overflow-hidden bg-stone-900 border border-stone-700 shadow-inner">
                            {/* Watermark Overlay (Floating on top of the document) */}
                            <div
                                className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-around items-center overflow-hidden opacity-15 select-none"
                                aria-hidden="true"
                            >
                                <div className="transform -rotate-12 text-center text-stone-300 font-mono text-sm sm:text-base font-w-bold whitespace-nowrap">
                                    {user.full_name} • {user.phone || ""} • منصة م. محمد رشاد
                                </div>
                                <div className="transform -rotate-12 text-center text-stone-300 font-mono text-sm sm:text-base font-w-bold whitespace-nowrap">
                                    نسخة محمية وخاصة • {user.phone || "معرف الطالب"} • {new Date().toLocaleDateString("ar-EG")}
                                </div>
                                <div className="transform -rotate-12 text-center text-stone-300 font-mono text-sm sm:text-base font-w-bold whitespace-nowrap">
                                    {user.full_name} • {user.phone || ""} • يمنع التداول أو النسخ
                                </div>
                            </div>

                            {/* Secure Embed with disabled toolbar & navpanes */}
                            {pdfUrl ? (
                                <object
                                    data={pdfUrl}
                                    type="application/pdf"
                                    className="w-full h-full border-0 bg-stone-900"
                                >
                                    <iframe
                                        title={book?.sectionable?.name || "عرض الكتاب"}
                                        src={pdfUrl}
                                        className="w-full h-full border-0"
                                        allow="autoplay"
                                    />
                                </object>
                            ) : (
                                <div className="flex-center-both h-full text-stone-400">
                                    لا يوجد رابط صالح لهذا الملف
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Book;
