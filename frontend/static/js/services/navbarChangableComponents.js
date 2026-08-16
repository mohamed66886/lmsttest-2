import React from "react";

import NavbarLink from "../layout/navbar/components/NavbarLink";
import DisclosureLink from "../layout/navbar/components/DisclosureLink";
import CenterIcon from "../components/ui/CenterIcon";

import logoTextDark from "../assets/logodark.png";
import logoTextLight from "../assets/logolight.png";

export const navLogoComponent = (darkmode) => (
    <div className="flex items-center space-x-2 space-x-reverse select-none py-1">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-yellow-500 to-amber-400 flex-center-both shadow-md text-stone-900 font-w-bold text-xl">
            ⚡
        </div>
        <div className="flex flex-col text-right pr-1">
            <span className="font-w-bold text-base sm:text-lg clr-text-primary leading-tight">
                م. محمد رشاد
            </span>
            <span className="text-[10px] text-stone-400 dark:text-stone-400 font-sans tracking-wide">
                البرمجة والذكاء الاصطناعي
            </span>
        </div>
    </div>
);
export const navbarClassName = (isNavbarHidden, isRTL, scrolling) =>
    ` ${isNavbarHidden && "hide-top"}  ${!isRTL ? "en" : ""} ${
        scrolling && "bg-primary-container"
    }`;
export const NavbarRegisterComponent = () => (
    <NavbarLink
        defualtHover="hover:bg-primary-container hover:text-stone-500 group"
        to="/register"
        className="bg-stone-500 clr-white border-2 border-stone-500 group"
    >
        <span className="flex-center-both font-h2 smooth text-stone-300 group-hover:text-stone-500 dark:group-hover:text-stone-500">
            <CenterIcon icon="ph:magnifying-glass-duotone" nY="0" />
        </span>
        <span className="flex-center-both">انشئ حسابك الآن !</span>
    </NavbarLink>
);
export const NavbarLoginComponent = ({ isRTL }) => (
    <NavbarLink
        to="/login"
        className="border border-yellow-400 border-opacity-0"
        defualtHover="hover:dark:border-opacity-100  hover-shadow group"
    >
        <CenterIcon
            icon="streamline:religion-symbol-peace-religion-peace-war-culture"
            className="text-yellow-500 dark:text-yellow-300 font-h1 group-hover:rotate-180 smooth"
            nY="0"
        />
        <span className="flex-center-both space-x-1 space-x-reverse">
            <span>تسجيل</span>
            <span className="text-yellow-500 dark:text-yellow-300">الدخول</span>
        </span>
    </NavbarLink>
);
export const DisclosureLoginComponent = ({ isRTL }) => (
    <DisclosureLink to="/login">
        <CenterIcon
            icon="streamline:religion-symbol-peace-religion-peace-war-culture"
            className="text-yellow-400 font-h1"
            nY="0"
        />

        <span className="flex-center-both">الدخول إلى حسابك</span>
    </DisclosureLink>
);
export const DisclosureRegisterComponent = () => (
    <DisclosureLink to="/register">
        <CenterIcon icon="ph:magnifying-glass-duotone" className="font-h1 text-stone-400" nY="0" />
        {/* <UserAddIcon className="h-6 w-6 text-yellow-300" /> */}
        <span className="flex-center-both">انشئ حسابك الآن !</span>
    </DisclosureLink>
);

export const domainName = "mohamed-rashad.com";
