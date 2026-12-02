// ==========================================
// Copeak Opening Final Visual
// 既存Splash → Final Artwork
// ==========================================

(() => {
    // Returning users already bypass the opening; do not preload or poll it.
    if (document.documentElement.classList.contains('cp-opening-seen')) return;

    const FINAL_IMAGE_DESKTOP =
    'opening-final.png';

const FINAL_IMAGE_MOBILE =
    'opening-final-mobile.png';

function getResponsiveFinalImage() {

    const isPortraitPhone =
        window.matchMedia(
            '(max-width: 900px) and (orientation: portrait)'
        ).matches;

    return isPortraitPhone
        ? FINAL_IMAGE_MOBILE
        : FINAL_IMAGE_DESKTOP;
}

const FINAL_IMAGE =
    getResponsiveFinalImage();
    const STYLE_ID =
        'copeak-opening-final-style';


    // ==========================================
    // CSSは先に登録
    // dynamicSplashScreen生成前でもOK
    // ==========================================

    if (
        !document.getElementById(
            STYLE_ID
        )
    ) {

        const style =
            document.createElement(
                'style'
            );

        style.id =
            STYLE_ID;

        style.textContent = `

            /* ----------------------------------
               INTRO
               最初は既存ロゴ＋taglineだけ表示
               ---------------------------------- */

            /* Keep the centered logo underneath the artwork during its crossfade. */
            #dynamicSplashScreen.copeak-final-visible:not(.cp-opening-fallback)::before {
                content: ''; position: absolute; inset: 0; pointer-events: none;
                background: url('/logo.png') center / clamp(112px, 18vw, 208px) auto no-repeat;
            }

            #dynamicSplashScreen
            .mach-anim-text,

            #dynamicSplashScreen
            #enterCopeakBtn {
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
            }


            #dynamicSplashScreen
            #splashContent {
                transition:
                    opacity .85s ease,
                    transform .85s ease,
                    filter .85s ease;
            }


            /* ----------------------------------
               Final Artwork Layer
               ---------------------------------- */

            #copeakOpeningFinal {
                position: absolute;
                inset: 0;

                z-index: 30;

                display: flex;
                align-items: center;
                justify-content: center;

                overflow: hidden;

                background: #020817;

                opacity: 0;

                transform:
                    scale(1.025);

                filter:
                    blur(8px);

                pointer-events: none;

                transition:
                    opacity 1.35s ease,
                    transform 1.6s
                    cubic-bezier(.2,.8,.2,1),
                    filter 1.25s ease;
            }


            #dynamicSplashScreen
            .copeak-final-visible
            #splashContent {
                opacity: 0 !important;

                transform:
                    scale(.94);

                filter:
                    blur(8px);

                pointer-events: none;
            }


            #dynamicSplashScreen
            #copeakOpeningFinal.is-visible {
                opacity: 1;

                transform:
                    scale(1);

                filter:
                    blur(0);

                pointer-events: auto;
            }


            /* ----------------------------------
               16:9の画像比率を必ず維持
               ---------------------------------- */

            .copeak-opening-final-stage {
                position: relative;

                width:
                    min(
                        100vw,
                        calc(100vh * 16 / 9)
                    );

                height:
                    min(
                        100vh,
                        calc(100vw * 9 / 16)
                    );

                flex: 0 0 auto;

                overflow: hidden;

                background: #020817;
            }


            .copeak-opening-final-image {
    position: absolute;
    inset: 0;

    width: 100%;
    height: 100%;

    display: block;

    object-fit: contain;

    user-select: none;
    -webkit-user-drag: none;

    -webkit-mask-image:
        linear-gradient(
            to right,
            transparent 0%,
            rgba(0,0,0,.35) 4%,
            rgba(0,0,0,.75) 8%,
            #000 12%,
            #000 88%,
            rgba(0,0,0,.75) 92%,
            rgba(0,0,0,.35) 96%,
            transparent 100%
        );

    mask-image:
        linear-gradient(
            to right,
            transparent 0%,
            rgba(0,0,0,.35) 4%,
            rgba(0,0,0,.75) 8%,
            #000 12%,
            #000 88%,
            rgba(0,0,0,.75) 92%,
            rgba(0,0,0,.35) 96%,
            transparent 100%
        );

    animation:
        copeakFinalBreath
        10s ease-in-out
        infinite alternate;
}

            /* ----------------------------------
               画像内のENTER COPEAKに
               実際のクリック領域を重ねる
               ---------------------------------- */

            .copeak-opening-enter-hit {
                position: absolute;

                left: 50%;
                top: 72.3%;

                width: 21%;
                height: 8.7%;

                transform:
                    translateX(-50%);

                z-index: 5;

                padding: 0;

                border: 0;
                border-radius: 999px;

                background:
                    transparent;

                cursor: pointer;

                color: transparent;
            }


            .copeak-opening-enter-hit:focus-visible {
                outline:
                    3px solid
                    rgba(52,211,153,.95);

                outline-offset:
                    5px;
            }


            /* 少しだけ生きているような動き */

            @keyframes
            copeakFinalBreath {

                from {
                    transform:
                        scale(1);
                }

                to {
                    transform:
                        scale(1.018);
                }
            }


            /* ----------------------------------
               Final artwork登場時の光
               ---------------------------------- */

            .copeak-opening-final-glow {
                position: absolute;
                inset: 0;

                z-index: 2;

                pointer-events: none;

                background:
                    radial-gradient(
                        circle at 50% 44%,
                        rgba(45,212,191,.15),
                        transparent 27%
                    );

                opacity: 0;

                animation:
                    copeakFinalGlow
                    2.4s ease-out
                    .3s forwards;
            }


            @keyframes
            copeakFinalGlow {

                0% {
                    opacity: 0;
                }

                35% {
                    opacity: 1;
                }

                100% {
                    opacity: .3;
                }
            }


            /* ----------------------------------
               reduced motion
               ---------------------------------- */
/* ==================================
   Smartphone Portrait Opening
   縦型専用画像を全面表示
   ================================== */

@media
(max-width: 700px)
and
(orientation: portrait) {

    #copeakOpeningFinal {
        background: #020817;
    }

    .copeak-opening-final-stage {
        width: 100vw;
        height: 100dvh;

        max-width: none;
        max-height: none;

        background: #020817;
    }

    .copeak-opening-final-image {
        width: 100%;
        height: 100%;

        object-fit: cover;

        -webkit-mask-image: none;
        mask-image: none;
    }

    .copeak-opening-final-enter-hit {
        left: 50%;
    }

    .copeak-opening-enter-hit {
        left: 50%;
        top: 40%;

        width: 52%;
        height: 8%;

        transform:
            translateX(-50%);
    }
}
            @media
            (prefers-reduced-motion: reduce) {

                #copeakOpeningFinal,
                #dynamicSplashScreen
                #splashContent,
                .copeak-opening-final-image,
                .copeak-opening-final-glow {

                    animation: none !important;

                    transition-duration:
                        .2s !important;
                }
            }

        `;

        document.head.appendChild(
            style
        );
    }


    // ==========================================
// 横型・縦型の両方を先に読み込む
// ==========================================

[
    FINAL_IMAGE_DESKTOP,
    FINAL_IMAGE_MOBILE
].forEach(src => {

    const preload =
        new Image();

    preload.src =
        src;
});


    // ==========================================
    // Final画面作成
    // ==========================================

    const openingDeadline = Date.now() + 15000;
    function installFinalOpening() {

        const splash =
            document.getElementById(
                'dynamicSplashScreen'
            );

        if (!splash) {

            // ui.jsのSplash生成を少し待つ
            if (Date.now() < openingDeadline) {
                requestAnimationFrame(installFinalOpening);
            }

            return;
        }


        if (
            document.getElementById(
                'copeakOpeningFinal'
            )
        ) {
            return;
        }


        const originalEnter =
            document.getElementById(
                'enterCopeakBtn'
            );


        if (!originalEnter) {

            console.warn(
                '[Copeak Opening] original enter button not found'
            );

            return;
        }


        // --------------------------------------
        // Final layer
        // --------------------------------------

        const finalLayer =
            document.createElement(
                'div'
            );

        finalLayer.id =
            'copeakOpeningFinal';


        const stage =
            document.createElement(
                'div'
            );

        stage.className =
            'copeak-opening-final-stage';


        const image =
            document.createElement(
                'img'
            );

        image.src =
            getResponsiveFinalImage();

        image.alt =
            'Welcome to Copeak';

        image.className =
            'copeak-opening-final-image';

            // ==========================================
// 端末を回転したときにも画像を切り替える
// ==========================================

function updateOpeningImage() {

    const nextImage =
        getResponsiveFinalImage();

    if (
        image.getAttribute('src') !==
        nextImage
    ) {
        image.src =
            nextImage;
    }
}

window.addEventListener(
    'orientationchange',
    () => {

        setTimeout(
            updateOpeningImage,
            150
        );
    }
);

window.addEventListener(
    'resize',
    updateOpeningImage
);

        const glow =
            document.createElement(
                'div'
            );

        glow.className =
            'copeak-opening-final-glow';


        const enterHit =
            document.createElement(
                'button'
            );

        enterHit.type =
            'button';

        enterHit.className =
            'copeak-opening-enter-hit';

        enterHit.setAttribute(
            'aria-label',
            'Enter Copeak'
        );

        enterHit.title =
            'Enter Copeak';


        stage.appendChild(
            image
        );

        stage.appendChild(
            glow
        );

        stage.appendChild(
            enterHit
        );

        finalLayer.appendChild(
            stage
        );

        splash.appendChild(
            finalLayer
        );


        // --------------------------------------
        // Intro → Final
        //
        // ロゴ表示から読み込み済みの新しい画像へ直接切り替える
        // --------------------------------------

        let settled = false;
        let fallbackTimer;
        const showFallback = () => {
            if (settled || !splash.isConnected) return;
            settled = true;
            clearTimeout(fallbackTimer);
            splash.classList.add('cp-opening-fallback');
            finalLayer.remove();
        };
        const revealFinal =
            () => {
                if (settled) return;
                settled = true;
                clearTimeout(fallbackTimer);

                if (
                    !document.body.contains(
                        splash
                    )
                ) {
                    return;
                }


                splash.classList.add(
                    'copeak-final-visible'
                );


                requestAnimationFrame(
                    () => {

                        finalLayer
                            .classList
                            .add(
                                'is-visible'
                            );
                    }
                );
            };


        // Decode before showing the new artwork; no legacy intro or fixed hold.
        const startReveal = () => {
            if (typeof image.decode === 'function') {
                image.decode().then(revealFinal, () => {
                    if (image.naturalWidth > 0) revealFinal();
                    else showFallback();
                });
            } else {
                revealFinal();
            }
        };
        fallbackTimer = setTimeout(showFallback, 15000);


        if (
            image.complete &&
            image.naturalWidth > 0
        ) {

            startReveal();

        } else {

            image.addEventListener(
                'load',
                startReveal,
                {
                    once: true
                }
            );


            image.addEventListener(
                'error',
                () => {

                    console.error(
    '[Copeak Opening] final opening image could not be loaded'
);
                    showFallback();
                },
                {
                    once: true
                }
            );
        }


        // --------------------------------------
        // Final画像のボタン
        //
        // ui.jsの既存ENTER処理をそのまま呼ぶ
        // → warp-animation
        // → splash.remove()
        //
        // 既存処理を書き換えない
        // --------------------------------------

        enterHit.addEventListener(
            'click',
            () => {

                originalEnter.click();
            }
        );
    }


    // ==========================================
    // Start
    // ==========================================

    if (
        document.readyState ===
        'loading'
    ) {

        window.addEventListener(
            'DOMContentLoaded',
            installFinalOpening
        );

    } else {

        installFinalOpening();
    }

})();