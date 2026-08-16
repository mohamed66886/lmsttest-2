import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@iconify/react";

import AuthContext from "../../context/AuthContext";

import "./MainSection.css";

const leftWatermelonSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g><path d="M 10 75 A 45 45 0 0 1 90 75 Z" fill="%23237a3e"/><path d="M 15 75 A 40 40 0 0 1 85 75 Z" fill="%23c3f5b0"/><path d="M 20 75 A 35 35 0 0 1 80 75 Z" fill="%23ef2a49"/><ellipse cx="38" cy="58" rx="2" ry="3.5" fill="%23111111"/><ellipse cx="50" cy="65" rx="2" ry="3.5" fill="%23111111"/><ellipse cx="62" cy="58" rx="2" ry="3.5" fill="%23111111"/></g></svg>`;
const rightWatermelonSvg = leftWatermelonSvg;

const MainSection = ({ title = false }) => {
    const { token } = useContext(AuthContext);

    return (
        <>
            <style>{`
        .hero-section-wrapper {
          width: 100%;
          position: relative;
          padding: 2.5rem 1rem 4rem 1rem;
        }

        .banner-board {
          background-image: url(/board-Cmfci6qG.webp);
          background-size: 100% 100%;
          background-position: center;
          background-repeat: no-repeat;
          display: flex;
          justify-content: center;
          align-items: center;
          position: relative;
          margin: 0 auto;
          min-height: 520px;
          max-height: 620px;
          width: 100%;
          max-width: 1280px;
          border-radius: 12px;
        }

        .teacher-content-box {
          z-index: 2;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 4%;
        }

        .info-card-container {
          width: 45%;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 5;
        }

        .info-card-body {
          padding: 36px 32px;
          border-radius: 36px;
          background-color: #ffffff;
          text-align: center;
          color: #1e1e1e;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
          width: 100%;
          max-width: 360px;
        }

        .info-card-body .teacher-title {
          font-weight: 800;
          font-size: 1.85rem;
          color: #111827;
          margin-bottom: 0.4rem;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
        }
        .info-card-body .subject-title { font-size: 1.25rem; margin: 0.4rem 0; font-weight: 700; color: #374151; }
        .info-card-body .tagline-title { font-size: 1.45rem; margin-top: 0.4rem; margin-bottom: 1.25rem; font-weight: 800; color: #111827; }

        .info-card-body .cta-button {
          display: inline-block; padding: 10px 44px; background-color: var(--primary, #94c952); color: #111827; text-align: center; border-radius: 40px; border: 2px solid #000000; cursor: pointer; font-size: 1.1rem; font-weight: 700; transition: all 0.25s ease; box-shadow: 0 5px 0 #000000; text-decoration: none;
        }

        .info-card-body .cta-button:hover { transform: translateY(-2px); box-shadow: 0 7px 0 #000000; background-color: #57f2aa; }

        .teacher-visual-container { width: 50%; height: 100%; display: flex; justify-content: center; align-items: flex-end; position: relative; z-index: 2; }
        .teacher-visual-container .teacher-image { max-width: 400px; max-height: 580px; height: 100%; object-fit: contain; position: relative; z-index: 3; }

        .watermelon-badge-left { position: absolute; bottom: 12%; left: 5%; width: 140px; height: 140px; z-index: 2; object-fit: contain; pointer-events: none; }
        .watermelon-badge-right { position: absolute; bottom: 12%; right: 5%; width: 140px; height: 140px; z-index: 2; object-fit: contain; pointer-events: none; }

        @media (max-width: 768px) {
          .hero-section-wrapper { padding: 1.5rem 0.75rem 6.5rem 0.75rem; }
          .banner-board { min-height: 410px; max-height: 460px; background-size: 100% 100%; overflow: visible; border-radius: 8px; display: flex; align-items: flex-end; justify-content: center; margin-top: 0; position: relative; }
          .teacher-content-box { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; padding: 0; width: 100%; height: 100%; position: relative; }
          .teacher-visual-container { position: absolute; top: 0; left: 0; right: 0; width: 100%; height: 340px; display: flex; align-items: flex-start; justify-content: center; z-index: 2; }
          .teacher-visual-container .teacher-image { max-width: 310px; max-height: 340px; object-fit: contain; }
          .watermelon-badge-left { width: 85px; height: 85px; left: 2%; top: 140px; bottom: auto; z-index: 1; }
          .watermelon-badge-right { width: 85px; height: 85px; right: 2%; top: 140px; bottom: auto; z-index: 1; }
          .info-card-container { width: 100%; position: relative; z-index: 10; margin-top: 170px; margin-bottom: -75px; }
          .info-card-body { width: 88%; max-width: 330px; padding: 26px 20px; border-radius: 38px; margin: 0 auto; box-shadow: 0 15px 35px rgba(0, 0, 0, 0.12); background-color: #ffffff; text-align: center; }
          .info-card-body .teacher-title { font-size: 1.75rem; font-weight: 800; color: #111827; margin-bottom: 0.4rem; margin-top: 0; }
          .info-card-body .subject-title { font-size: 1.15rem; margin: 0.3rem 0; font-weight: 700; color: #374151; }
          .info-card-body .tagline-title { font-size: 1.25rem; margin-top: 0.3rem; margin-bottom: 1.25rem; font-weight: 800; color: #111827; }
          .info-card-body .cta-button { padding: 10px 42px; font-size: 1.05rem; width: auto; display: inline-block; }
        }
      `}</style>

            <div className="hero-section-wrapper bg-background dark:bg-foreground" dir="rtl">
                <div className="banner-board">
                    <div className="teacher-content-box">
                        <div className="info-card-container">
                            <div className="info-card-body">
                                <h2 className="teacher-title">
                                    <span>م/ محمد رشاد</span>
                                    <Icon icon="material-symbols:verified-rounded" className="text-[#1d9bf0] text-2xl flex-shrink-0" />
                                </h2>
                                <p className="subject-title">منصتك في البرمجة والذكاء الاصطناعي ..</p>
                                <p className="tagline-title">بيتك ومطرحك</p>
                                {!token && (
                                    <Link to="/register" className="cta-button">
                                        سجل معانا
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="teacher-visual-container">
                          <img src="/mohamed.png" alt="م / محمد رشاد" className="teacher-image" width="360" height="800" />
                            <img
                                src="/assets/left-watermelon-BZ2zXisV.webp"
                                onError={(e) => { e.currentTarget.src = leftWatermelonSvg; }}
                                alt="" className="watermelon-badge-left" width="140" height="140" />
                            <img
                                src="/assets/right-watermelon-BZ0EMvW5.webp"
                                onError={(e) => { e.currentTarget.src = rightWatermelonSvg; }}
                                alt="" className="watermelon-badge-right" width="140" height="140" />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default MainSection;
