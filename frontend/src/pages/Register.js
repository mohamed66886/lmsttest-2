import React, { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    isMultiYear,
    loginPageColor,
    registerPageColor,
    registerPageIcon,
} from "../services/defaultSettings";

import AuthContext from "../context/AuthContext";

import auth from "../services/authServices";
import http from "../services/httpServices";
import modal from "../services/modalServices";
import page from "../services/pageServices";
import { years } from "../services/yearSevices";
import { handleFormErrors, handleFormSubmit, handleInputChange } from "../services/formServices";

import SigningForm from "../components/form/singingForm/SigningForm";
import InputField from "../components/form/elements/InputField";
import InputIcon from "../components/form/elements/InputIcon";
import Button from "../components/ui/Button";

import registerPicture from "../assets/register.svg";
import a from "../services/analyticsServices";

const Register = () => {
    const [governments, setGovernments] = useState([]);
    const [step, setStep] = useState(1);
    
    const [user, setUser] = useState({
        first_name: "",
        second_name: "",
        third_name: "",
        last_name: "",
        national_id: "",
        gender: "ذكر",
        phone: "",
        father_phone: "",
        government_id: "",
        year: 1,
        education_type: "عام",
        email: "",
        password: "",
        password_confirmation: "",
    });
    
    const [birthCertificate, setBirthCertificate] = useState(null);

    const [errors, setErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);

    const { setUser: authUser } = useContext(AuthContext);

    async function getGovernments() {
        const { data } = await http.get("/api/governments");
        setGovernments(data);
        user["government_id"] = data[0] ? data[0]["value"] : "";
        setUser({...user});
    }

    useEffect(() => {
        getGovernments();
        const currentTitle = page.getCurrentTitle();
        page.setTitle("انشاء حساب");
        return () => {
            page.setTitle(currentTitle);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const validateStep = () => {
        let currentErrors = {};
        const arabicRegex = /^[\u0600-\u06FF\s]+$/;
        
        if (step === 1) {
            if (!user.first_name) currentErrors.first_name = "مطلوب";
            else if (!arabicRegex.test(user.first_name)) currentErrors.first_name = "يجب أن يكون باللغة العربية";
            
            if (!user.second_name) currentErrors.second_name = "مطلوب";
            else if (!arabicRegex.test(user.second_name)) currentErrors.second_name = "يجب أن يكون باللغة العربية";
            
            if (!user.third_name) currentErrors.third_name = "مطلوب";
            else if (!arabicRegex.test(user.third_name)) currentErrors.third_name = "يجب أن يكون باللغة العربية";
            
            if (!user.last_name) currentErrors.last_name = "مطلوب";
            else if (!arabicRegex.test(user.last_name)) currentErrors.last_name = "يجب أن يكون باللغة العربية";
            
            if (!user.national_id) currentErrors.national_id = "مطلوب";
            if (!birthCertificate) currentErrors.birth_certificate = "يرجى رفع شهادة الميلاد";
        } else if (step === 2) {
            if (!user.phone) currentErrors.phone = "مطلوب";
            if (!user.father_phone) currentErrors.father_phone = "مطلوب";
            if (user.phone && user.father_phone && user.phone === user.father_phone) {
                currentErrors.father_phone = "لا يمكن أن يكون نفس رقم الطالب";
            }
        } else if (step === 3) {
            if (!user.password) currentErrors.password = "مطلوب";
            if (!user.password_confirmation) currentErrors.password_confirmation = "مطلوب";
            if (user.password !== user.password_confirmation) {
                currentErrors.password_confirmation = "كلمة السر غير متطابقة";
            }
        }
        
        setErrors(currentErrors);
        return Object.keys(currentErrors).length === 0;
    };

    const handleNext = (e) => {
        e.preventDefault();
        if (validateStep()) {
            setStep(step + 1);
        } else {
            toast.error("يرجى التأكد من البيانات المدخلة");
        }
    };

    const handlePrev = (e) => {
        e.preventDefault();
        setStep(step - 1);
    };

    const handleFileChange = (e) => {
        setBirthCertificate(e.target.files[0]);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validateStep()) {
            registerUser();
        } else {
            toast.error("يرجى التأكد من البيانات المدخلة");
        }
    };

    const navigate = useNavigate();
    const { state } = useLocation();

    const redirect = () => {
        if (!state) {
            navigate("/home");
        } else {
            navigate(state.prevPath);
        }
    };

    const registerUser = async () => {
        setIsLoading(true);
        try {
            await http.get("/sanctum/csrf-cookie");
            const visitorVisitId = a.getVisitorVisit();
            
            const formData = new FormData();
            formData.append("first_name", user.first_name);
            formData.append("second_name", user.second_name);
            formData.append("third_name", user.third_name);
            formData.append("last_name", user.last_name);
            formData.append("national_id", user.national_id);
            formData.append("gender", user.gender);
            formData.append("phone", parseInt(user.phone) || 0);
            formData.append("father_phone", parseInt(user.father_phone) || 0);
            formData.append("government_id", user.government_id);
            formData.append("year", user.year);
            formData.append("education_type", user.education_type);
            formData.append("email", user.email);
            formData.append("password", user.password);
            formData.append("password_confirmation", user.password_confirmation);
            formData.append("visitor_visit_id", visitorVisitId);
            
            if (birthCertificate) {
                formData.append("birth_certificate", birthCertificate);
            }

            const result = await http.post("api/auth/register", formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            auth.authenticate(result.data.token, result.data.user);
            authUser({
                ...result.data.user,
            });
            setIsLoading(false);
            modal.message({
                title: "تم انشاء حسابك و تسجيل الدخول بنجاح !",
                text: "اضغط حسنًا للإستمرار",
                callback: redirect,
            });
        } catch ({ response }) {
            setIsLoading(false);
            if (response && response.data && response.data.errors) {
                setErrors(response.data.errors);
            } else if (response && response.data && response.data.message) {
                toast.error(response.data.message);
            } else {
                toast.error("حدث خطأ غير معروف");
            }
        }
    };

    let fields = null;
    
    if (step === 1) {
        fields = (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-6">
                <InputField
                    id="first_name" placeholder="الاسم الأول" icon={<InputIcon icon="icon-park-solid:edit-name" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="second_name" placeholder="الاسم الثاني" icon={<InputIcon icon="icon-park-solid:edit-name" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="third_name" placeholder="الاسم الثالث" icon={<InputIcon icon="icon-park-solid:edit-name" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="last_name" placeholder="الاسم الأخير" icon={<InputIcon icon="icon-park-solid:edit-name" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="national_id" placeholder="الرقم القومي" icon={<InputIcon icon="bx:id-card" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors} className="lg:col-span-2"
                />
                <InputField
                    id="gender" placeholder="النوع" type="select"
                    options={[{name: "ذكر", value: "ذكر"}, {name: "انثي", value: "انثي"}]}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors} className="lg:col-span-2"
                />
                <div className="flex flex-col space-y-2 lg:col-span-2">
                    <label className="text-gray-700 font-w-bold">رفع شهادة الميلاد</label>
                    <div
                        className="file-upload-wrapper relative h-[62px] w-full overflow-hidden rounded-[18px] border border-[#d7d7d7] bg-[#efefef]"
                        data-text={birthCertificate ? birthCertificate.name : "ارفع شهادة الميلاد"}
                    >
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="w-full h-full"
                        />
                    </div>
                    {errors.birth_certificate && <span className="text-red-500 text-sm">{errors.birth_certificate}</span>}
                </div>
            </div>
        );
    } else if (step === 2) {
        fields = (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-6">
                <InputField
                    id="phone" placeholder="رقم الهاتف" icon={<InputIcon icon="ant-design:phone-filled" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="father_phone" placeholder="رقم هاتف ولي الأمر" icon={<InputIcon icon="ant-design:phone-filled" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="government_id" placeholder="اختر محافظتك" type="select" options={governments}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors} className="lg:col-span-2"
                />
                {isMultiYear && (
                    <InputField
                        id="year" placeholder="اختر الصف الدراسي" type="select" options={years.filter((v, i) => i < 3)}
                        onChange={handleInputChange} data={user} setData={setUser} errors={errors} className="lg:col-span-2"
                    />
                )}
                <InputField
                    id="education_type" placeholder="نوع التعليم" type="select"
                    options={[{name: "عام", value: "عام"}, {name: "خاص", value: "خاص"}, {name: "لغات", value: "لغات"}]}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors} className="lg:col-span-2"
                />
            </div>
        );
    } else if (step === 3) {
        fields = (
            <div className="grid grid-cols-1 gap-x-6 gap-y-6">
                <InputField
                    id="email" placeholder="البريد الإلكتروني (اختياري)" icon={<InputIcon icon="bx:at" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="password" placeholder="كلمة السر" type="password" icon={<InputIcon icon="ri:lock-password-fill" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
                <InputField
                    id="password_confirmation" placeholder="تأكيد كلمة السر" type="password" icon={<InputIcon icon="ri:lock-password-fill" />}
                    onChange={handleInputChange} data={user} setData={setUser} errors={errors}
                />
            </div>
        );
    }

    return (
        <SigningForm
            className="space-y-6"
            headTitle={"أنشء حسابك الآن :"}
            headIcon={registerPageIcon}
            picture={registerPicture}
            description={"ادخل بياناتك بشكل صحيح للحصول علي افضل تجربة داخل الموقع"}
            onSubmit={step === 3 ? handleSubmit : handleNext}
            fields={fields}
            color={registerPageColor}
            secondaryColor={loginPageColor}
            buttons={
                <>
                    {step > 1 && (
                        <Button
                            type="button"
                            onClick={handlePrev}
                            className="px-10 py-3 bg-gray-500 hover:bg-gray-600"
                            color="gray"
                        >
                            السابق
                        </Button>
                    )}
                    {step < 3 ? (
                        <Button
                            type="button"
                            onClick={handleNext}
                            className="px-10 py-3"
                            color={registerPageColor}
                        >
                            التالي
                        </Button>
                    ) : (
                        <Button
                            type="submit"
                            isLoading={isLoading}
                            className="px-20 py-3"
                            color={registerPageColor}
                        >
                            انشئ الحساب !
                        </Button>
                    )}
                </>
            }
            altLink={"/login"}
            alt="يوجد لديك حساب بالفعل؟"
            altColored={"ادخل إلى حسابك الآن !"}
        />
    );
};

export default Register;
