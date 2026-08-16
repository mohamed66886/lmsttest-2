import React from "react";
import AdminContainer from "../../components/ui/AdminContainer";
import { description } from "../../utils/ar";
import { isObjectEmpty } from "../../utils/objects";

const SubscriptionResult = ({
    result = {},
    successfulPlaceholder = `كورسات تم\nتفعيلها`,
    duplicatedPlaceholder = `كورسات مشترك\nبها بالفعل`,
}) => {
    const data = result || {};
    const users = data.users || {};
    const notFoundUsers = data.not_found_users || [];

    const isUsersEmpty = !users || isObjectEmpty(users);
    const isNotFoundEmpty = !notFoundUsers || isObjectEmpty(notFoundUsers);

    const renderCell = (val, isSuccess = true) => {
        if (val === null || val === undefined) return "---";
        if (typeof val === "object") {
            const keys = Object.keys(val);
            if (keys.length === 0) return "---";
            return keys.map((key) => (
                <span
                    key={key}
                    className={`rounded-md font-small ${
                        isSuccess ? "bg-teal-500" : "bg-yellow-500"
                    } clr-white px-2 py-1`}
                >
                    {val[key]}
                </span>
            ));
        }
        return (
            <span
                className={`rounded-md font-small ${
                    isSuccess ? "bg-teal-500" : "bg-yellow-500"
                } clr-white px-2 py-1`}
            >
                {String(val)}
            </span>
        );
    };

    return (
        <AdminContainer customTitle="نتيجة العملية">
            {isUsersEmpty && (
                <>
                    <div className="bg-rose-400 rounded-md clr-white px-4 py-2">
                        كل الأرقام المدخلة لم يتم العثور عليها!
                    </div>
                    <div className="h-0.5 bg-secondary-container smooth w-full"></div>
                </>
            )}
            {!isNotFoundEmpty ? (
                <>
                    <div className="w-full justify-start font-h2">
                        لم يتم العثور علي هذه الأرقام :
                    </div>
                    <table className="table-auto w-full table-style">
                        <thead className="">
                            <tr>
                                <th className="h-12 text-center"></th>
                                <th className="h-12 text-center">رقم التليفون</th>
                            </tr>
                        </thead>
                        <tbody className="">
                            {Object.keys(notFoundUsers).map((index) => {
                                return (
                                    <tr key={index}>
                                        <td className="h-12 text-center">{parseInt(index) + 1}</td>
                                        <td className="h-12 text-center">
                                            {notFoundUsers[index]}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    <div className="h-0.5 bg-secondary-container smooth w-full"></div>
                </>
            ) : (
                <>
                    <div className="bg-blue-400 rounded-md clr-white px-4 py-2">
                        تم العثور علي كل الأرقام المدخلة!
                    </div>
                    <div className="h-0.5 bg-secondary-container smooth w-full"></div>
                </>
            )}

            {!isUsersEmpty ? (
                <>
                    <div className="w-full justify-start font-h2">نتائج الأرقام المدخلة</div>
                    <table className="table-auto w-full table-style">
                        <thead className="">
                            <tr>
                                <th className="h-12 text-center"></th>
                                <th className="h-12 text-center">رقم التليفون</th>
                                <th className="h-12 text-center">الاسم</th>
                                <th className="h-12 text-center">
                                    {description(successfulPlaceholder)}
                                </th>
                                <th className="h-12 text-center">
                                    {description(duplicatedPlaceholder)}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="">
                            {Object.keys(users).map((index) => (
                                <tr key={index}>
                                    <td className="h-12 text-center">{parseInt(index) + 1}</td>
                                    <td className="h-12 text-center">
                                        {users[index]?.phone ?? users[index]?.user_phone ?? users[index] ?? "---"}
                                    </td>
                                    <td className="h-12 text-center">
                                        {users[index]?.name ?? users[index]?.full_name ?? "---"}
                                    </td>
                                    <td className="h-12 text-center">
                                        <div className="flex-center-both flex-col space-y-1">
                                            {renderCell(users[index]?.successful, true)}
                                        </div>
                                    </td>
                                    <td className="h-12 text-center">
                                        <div className="flex-center-both flex-col space-y-1">
                                            {renderCell(users[index]?.duplicated, false)}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div className="h-0.5 bg-secondary-container smooth w-full"></div>
                </>
            ) : (
                ""
            )}
        </AdminContainer>
    );
};

export default SubscriptionResult;
