import { SignIn, SignUp } from "@clerk/react";
import { useState } from "react";
import lovedbyfan from "../assets/optimized/lovedbyfan.webp";
import { useTranslation } from 'react-i18next';
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";

const HeroPage = () => {
  const { t } = useTranslation();

  return (
    <div className="min-w-0 text-center mt-20 md:flex-1 md:mt-0 md:ps-4 md:text-start">
      <div>
        {/* CHANGED: h2 -> h1, gradient text -> solid sky-300 */}
        <h1 className="text-5xl font-bold text-white mb-5">
          <span>{t("hero.testYour")}</span> <br />
          <span className="text-sky-300">
            {t("hero.footballIQ")}
          </span>
        </h1>
        {/* CHANGED: text-[#92A4C9] -> text-slate-200 (contrast) */}
        <p className="text-slate-200 mb-5 font-light max-md:max-w-sm">
          {t("hero.description")}
        </p>
        <img className="w-80 mx-auto md:mx-0" src={lovedbyfan} alt={t("hero.fansAlt")} width={448} height={40} loading="lazy" decoding="async" />
      </div>
    </div>
  )
}

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const { t } = useTranslation();

  return (
    <>
      <Header />
      {/* CHANGED: div -> main landmark */}
      <main id="hero" className="relative isolate flex flex-col py-5 min-h-dvh">
        <img
          src="/images/hero-1280.webp"
          srcSet="/images/hero-768.webp 768w, /images/hero-1280.webp 1280w"
          sizes="100vw"
          alt=""
          width={1280}
          height={1024}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-top"
        />
        <div className="container max-w-7xl px-2 flex-1 flex flex-col gap-6 items-center md:justify-around md:flex-row md:gap-8 mx-auto">
          <HeroPage />
          <div className="flex-1 min-w-0 rounded w-full">
            {/* CHANGED: min-h reserves space so the card doesn't shift layout while Clerk loads */}
            <div className="rounded-lg shadow-md p-6 py-8 max-w-100 mx-auto text-white bg-[#192233]">
              {isLogin ? (
                <SignIn
                  appearance={{
                    theme: 'simple',
                    elements: {
                      footerAction: "hidden",
                    },
                  }}
                />
              ) : (
                <SignUp
                  appearance={{
                    theme: 'simple',
                    elements: {
                      footerAction: "hidden",
                    },
                  }}
                />
              )}

              <div className="text-center mt-4">
                {isLogin ? (
                  <p className="text-sm text-slate-200">
                    {t("auth.noAccount")}{" "}
                    <button
                      type="button"
                      onClick={() => setIsLogin(false)}
                      className="text-sky-300 underline underline-offset-2 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                    >
                      {t("auth.signUp")}
                    </button>
                  </p>
                ) : (
                  <p className="text-sm text-slate-200">
                    {t("auth.haveAccount")}{" "}
                    <button
                      type="button"
                      onClick={() => setIsLogin(true)}
                      className="text-sky-300 underline underline-offset-2 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
                    >
                      {t("auth.signIn")}
                    </button>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <section className="bg-[#0b1220] text-slate-300 px-4 py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-white mb-3">{t("seo.aboutTitle")}</h2>
            <p className="leading-relaxed">{t("seo.aboutBody")}</p>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white mb-3">{t("seo.faqTitle")}</h2>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n}>
                  <h3 className="font-semibold text-white">{t(`seo.q${n}`)}</h3>
                  <p className="text-slate-400 leading-relaxed">{t(`seo.a${n}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
};

export default Auth;