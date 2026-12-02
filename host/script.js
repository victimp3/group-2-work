/* ==========================================
   TICKET GUIDANCE KIOSK
   EN / EST / RU — single language system
   ========================================== */

(() => {
    "use strict";

    // ------------------------------------------
    // 1. ELEMENTS
    // ------------------------------------------

    const $ = (id) => document.getElementById(id);

    const homeScreen = $("homeScreen");
    const mapScreen = $("mapScreen");

    const scanButton = $("scanButton");
    const manualOpen = $("manualOpen");
    const helpOpen = $("helpOpen");

    const manualModal = $("manualModal");
    const helpModal = $("helpModal");

    const manualForm = $("manualForm");
    const seatInput = $("seatInput");
    const inputError = $("inputError");

    const manualCancel = $("manualCancel");
    const helpClose = $("helpClose");

    const printButton = $("printButton");
    const newTicketButton = $("newTicketButton");

    const seatMap = $("seatMap");

    const seatHeading = $("seatHeading");
    const seatSummary = $("seatSummary");
    const routeText = $("routeText");

    const toast = $("toast");


    // ------------------------------------------
    // 2. APPLICATION STATE
    // ------------------------------------------

    let currentSeat = null;
    let currentLanguage = "en";
    let toastTimeout = null;
    let activeToastKey = null;

    // ------------------------------------------
    // RFID / HOST CONNECTION
    // ------------------------------------------

    const HOST_STATE_URL = "/api/state";
    const HOST_POLL_INTERVAL = 1000;
    const HOST_REQUEST_TIMEOUT = 2500;
    const DISMISSED_TICKET_KEY = "ticketKioskDismissedTicketAt";

    let hostAvailable = false;
    let hostStatusKnown = false;
    let lastReaderStatus = null;
    let lastHandledTicketAt = null;
    let currentTicketAt = null;
    let lastDismissedTicketAt = null;
    let hostPollTimer = null;
    let hostPollInProgress = false;


    // ------------------------------------------
    // 3. TRANSLATIONS
    // Keys match data-i18n values in index.html.
    // ------------------------------------------

    const translations = {

        // ENGLISH
        en: {
            documentTitle: "Ticket Guidance Kiosk",
            brand: "TICKET GUIDANCE",
            languageLabel: "Language selection",

            homeTitle: "Find Your Seat",
            homeSubtitle: "Tap your ticket or wristband to begin",
            scanHint: "Hold your ticket or wristband near the reader",
            manualButton: "Enter seat number manually",
            helpButton: "Need help?",
            or: "OR",

            footerText:
                "After we find your seat, your map will be shown on screen and you can also print it.",

            seatingPlan: "SEATING PLAN",
            seatLegend: "Your seat",
            routeLegend: "Your route",
            yourSeat: "YOUR SEAT",
            routeHeading: "HOW TO GET THERE",

            printButton: "Print Map",
            newTicketButton: "New Ticket",

            manualTitle: "Enter Your Seat Number",
            manualDescription: "Enter the seat number shown on your ticket.",
            seatPlaceholder: "For example, B3",
            seatInputLabel: "Seat number",
            manualSubmit: "Find My Seat",
            manualCancel: "Cancel",

            invalidSeat: "Please enter a valid seat number (A1–C4).",

            helpTitle: "Need help?",
            helpDescription:
                "1. Hold your ticket or wristband near the reader.<br><br>" +
                "2. Alternatively, enter your seat number manually.<br><br>" +
                "3. Follow the highlighted route on the map.<br><br>" +
                "4. You can print your map if needed.",

            closeButton: "Close",

            stage: "STAGE",
            entrance: "ENTRANCE",

            routeExplanation:
                "Follow the dotted line. It guides you through the aisles without crossing other seats.",

            scanSuccess: "Ticket scanned successfully!",
            manualSuccess: "Seat found!",
            newTicketMessage: "Ready for the next visitor.",
            printMessage: "Preparing your map for printing.",

            scanHintMessage: "Hold your ticket or wristband near the reader. It will be scanned automatically.",
            readerOfflineMessage: "The ticket reader is offline. Please ask an organiser for help.",
            readerNotReadyMessage: "The ticket reader is not ready. Please try again shortly.",
            readerReadyMessage: "The reader is ready. You can scan your ticket now.",
            hostUnavailableMessage: "The ticket guidance system is temporarily unavailable. Please try again.",
            hostRestoredMessage: "Connection restored. You can scan your ticket now.",
            unknownTicketMessage: "This ticket is not recognised. Please ask an organiser.",

            directions: (seat) => {
                const row = seat[0];
                const column = Number(seat[1]);

                if (column === 1) {
                    return `From the entrance, follow the centre aisle towards the stage. Turn left along the top aisle, then follow the left aisle to row ${row}. Turn right to seat 1.`;
                }

                if (column === 2) {
                    return `From the entrance, follow the centre aisle to row ${row}. Turn left to seat 2.`;
                }

                if (column === 3) {
                    return `From the entrance, follow the centre aisle to row ${row}. Turn right to seat 3.`;
                }

                return `From the entrance, follow the centre aisle towards the stage. Turn right along the top aisle, then follow the right aisle to row ${row}. Turn left to seat 4.`;
            }
        },


        // ESTONIAN
        et: {
            documentTitle: "Istekoha leidmise kiosk",
            brand: "PILETIJUHIS",
            languageLabel: "Keele valik",

            homeTitle: "Leia oma istekoht",
            homeSubtitle: "Alustamiseks viipa piletit või käepaela",
            scanHint: "Hoia piletit või käepaela lugeja lähedal",
            manualButton: "Sisesta istekoha number käsitsi",
            helpButton: "Vajad abi?",
            or: "VÕI",

            footerText:
                "Kui oleme sinu istekoha leidnud, kuvatakse kaart ekraanil ja saad selle ka välja printida.",

            seatingPlan: "ISTEKOHTADE PLAAN",
            seatLegend: "Sinu istekoht",
            routeLegend: "Sinu teekond",
            yourSeat: "SINU ISTEKOHT",
            routeHeading: "KUIDAS KOHALE JÕUDA",

            printButton: "Prindi kaart",
            newTicketButton: "Uus pilet",

            manualTitle: "Sisesta oma istekoha number",
            manualDescription: "Sisesta piletile märgitud istekoha number.",
            seatPlaceholder: "Näiteks B3",
            seatInputLabel: "Istekoha number",
            manualSubmit: "Leia minu istekoht",
            manualCancel: "Tühista",

            invalidSeat: "Palun sisesta korrektne istekoha number (A1–C4).",

            helpTitle: "Vajad abi?",
            helpDescription:
                "1. Hoia piletit või käepaela lugeja lähedal.<br><br>" +
                "2. Võid istekoha numbri sisestada ka käsitsi.<br><br>" +
                "3. Järgi kaardil esile tõstetud teekonda.<br><br>" +
                "4. Vajadusel saad kaardi välja printida.",

            closeButton: "Sulge",

            stage: "LAVA",
            entrance: "SISSEPÄÄS",

            routeExplanation:
                "Järgi punktiirjoont. See juhatab sind läbi vahekäikude, teisi istekohti ületamata.",

            scanSuccess: "Pilet loetud!",
            manualSuccess: "Istekoht leitud!",
            newTicketMessage: "Valmis järgmise külastaja jaoks.",
            printMessage: "Kaarti valmistatakse printimiseks.",

            scanHintMessage: "Hoia piletit või käepaela lugeja lähedal. Pilet loetakse automaatselt.",
            readerOfflineMessage: "Piletiskanner ei ole ühendatud. Palun pöördu korraldaja poole.",
            readerNotReadyMessage: "Piletiskanner ei ole valmis. Palun proovi hetke pärast uuesti.",
            readerReadyMessage: "Lugeja on valmis. Võid nüüd pileti skannida.",
            hostUnavailableMessage: "Piletijuhiste süsteem ei ole praegu saadaval. Palun proovi uuesti.",
            hostRestoredMessage: "Ühendus on taastatud. Võid nüüd pileti skannida.",
            unknownTicketMessage: "Piletit ei tuvastatud. Palun pöördu korraldaja poole.",

            directions: (seat) => {
                const row = seat[0];
                const column = Number(seat[1]);

                if (column === 1) {
                    return `Sissepääsust liigu mööda keskmist vahekäiku lava poole. Pööra vasakule ja liigu mööda vasakut vahekäiku reani ${row}. Seejärel pööra paremale istmele 1.`;
                }

                if (column === 2) {
                    return `Sissepääsust liigu mööda keskmist vahekäiku reani ${row}. Pööra vasakule istmele 2.`;
                }

                if (column === 3) {
                    return `Sissepääsust liigu mööda keskmist vahekäiku reani ${row}. Pööra paremale istmele 3.`;
                }

                return `Sissepääsust liigu mööda keskmist vahekäiku lava poole. Pööra paremale ja liigu mööda paremat vahekäiku reani ${row}. Seejärel pööra vasakule istmele 4.`;
            }
        },


        // RUSSIAN
        ru: {
            documentTitle: "Киоск для поиска места",
            brand: "НАВИГАЦИЯ ПО БИЛЕТАМ",
            languageLabel: "Выбор языка",

            homeTitle: "Найдите своё место",
            homeSubtitle: "Приложите билет или браслет, чтобы начать",
            scanHint: "Поднесите билет или браслет к считывателю",
            manualButton: "Ввести номер места вручную",
            helpButton: "Нужна помощь?",
            or: "ИЛИ",

            footerText:
                "После того как мы найдём ваше место, карта появится на экране. Вы также сможете её распечатать.",

            seatingPlan: "СХЕМА ЗАЛА",
            seatLegend: "Ваше место",
            routeLegend: "Ваш маршрут",
            yourSeat: "ВАШЕ МЕСТО",
            routeHeading: "КАК ДОБРАТЬСЯ",

            printButton: "Распечатать карту",
            newTicketButton: "Новый билет",

            manualTitle: "Введите номер места",
            manualDescription: "Введите номер места, указанный в вашем билете.",
            seatPlaceholder: "Например, B3",
            seatInputLabel: "Номер места",
            manualSubmit: "Найти моё место",
            manualCancel: "Отмена",

            invalidSeat: "Введите корректный номер места (A1–C4).",

            helpTitle: "Нужна помощь?",
            helpDescription:
                "1. Поднесите билет или браслет к считывателю.<br><br>" +
                "2. Также вы можете ввести номер места вручную.<br><br>" +
                "3. Следуйте по выделенному маршруту на карте.<br><br>" +
                "4. При необходимости вы можете распечатать карту.",

            closeButton: "Закрыть",

            stage: "СЦЕНА",
            entrance: "ВХОД",

            routeExplanation:
                "Следуйте пунктирной линии. Она проведёт вас по проходам, не пересекая другие места.",

            scanSuccess: "Билет успешно считан!",
            manualSuccess: "Место найдено!",
            newTicketMessage: "Киоск готов к следующему посетителю.",
            printMessage: "Подготовка карты к печати.",

            scanHintMessage: "Поднесите билет или браслет к считывателю. Билет будет считан автоматически.",
            readerOfflineMessage: "Считыватель билетов не подключён. Обратитесь за помощью к организатору.",
            readerNotReadyMessage: "Считыватель билетов не готов. Попробуйте ещё раз через некоторое время.",
            readerReadyMessage: "Считыватель готов. Теперь можно приложить билет.",
            hostUnavailableMessage: "Система навигации временно недоступна. Попробуйте ещё раз.",
            hostRestoredMessage: "Соединение восстановлено. Теперь можно приложить билет.",
            unknownTicketMessage: "Билет не распознан. Обратитесь к организатору.",

            directions: (seat) => {
                const row = seat[0];
                const column = Number(seat[1]);

                if (column === 1) {
                    return `От входа следуйте по центральному проходу в сторону сцены. Поверните налево, затем двигайтесь по левому проходу до ряда ${row}. Поверните направо к месту 1.`;
                }

                if (column === 2) {
                    return `От входа следуйте по центральному проходу до ряда ${row}. Поверните налево к месту 2.`;
                }

                if (column === 3) {
                    return `От входа следуйте по центральному проходу до ряда ${row}. Поверните направо к месту 3.`;
                }

                return `От входа следуйте по центральному проходу в сторону сцены. Поверните направо, затем двигайтесь по правому проходу до ряда ${row}. Поверните налево к месту 4.`;
            }
        }

    };


    // ------------------------------------------
    // 4. LANGUAGE MANAGEMENT
    // ------------------------------------------

    function normalizeLanguage(language) {
        const value = String(language || "en").trim().toLowerCase();

        if (value === "est" || value === "estonian") return "et";
        if (value === "english") return "en";
        if (value === "russian") return "ru";

        return Object.prototype.hasOwnProperty.call(translations, value)
            ? value
            : "en";
    }


    function translateStaticElements() {
        const t = translations[currentLanguage];

        document.querySelectorAll("[data-i18n]").forEach(element => {
            const key = element.dataset.i18n;

            if (!Object.prototype.hasOwnProperty.call(t, key)) {
                console.warn(`Missing translation key: ${key}`);
                return;
            }

            if (key === "helpDescription") {
                element.innerHTML = t[key];
            } else if (typeof t[key] === "string") {
                element.textContent = t[key];
            }
        });

        if (seatInput) {
            seatInput.placeholder = t.seatPlaceholder;
            seatInput.setAttribute("aria-label", t.seatInputLabel);
        }

        if (scanButton) {
            scanButton.setAttribute("aria-label", t.scanHint);
        }

        if (manualOpen) {
            manualOpen.setAttribute("aria-label", t.manualButton);
        }

        if (helpOpen) {
            helpOpen.setAttribute("aria-label", t.helpButton);
        }

        const languageSwitcher = document.querySelector(".language-switcher");

        if (languageSwitcher) {
            languageSwitcher.setAttribute("aria-label", t.languageLabel);
        }

        document.querySelectorAll("[data-lang]").forEach(button => {
            const isActive =
                normalizeLanguage(button.dataset.lang) === currentLanguage;

            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });

        document.documentElement.lang = currentLanguage;
        document.title = t.documentTitle;
    }


    function changeLanguage(language, savePreference = true) {
        currentLanguage = normalizeLanguage(language);

        if (savePreference) {
            try {
                localStorage.setItem("ticketKioskLanguage", currentLanguage);
            } catch (error) {
                // The interface still works if localStorage is unavailable.
            }
        }

        translateStaticElements();

        if (currentSeat) {
            updateSeatInformation(currentSeat);
            renderSeatMap(currentSeat);
        }

        if (inputError && !inputError.hidden) {
            inputError.textContent =
                translations[currentLanguage].invalidSeat;
        }

        if (toast && !toast.hidden && activeToastKey) {
            toast.textContent =
                translations[currentLanguage][activeToastKey];
        }
    }


    // ------------------------------------------
    // 5. SCREEN MANAGEMENT
    // ------------------------------------------

    function setVisibility(element, visible) {
        if (!element) return;

        element.hidden = !visible;
        element.setAttribute("aria-hidden", String(!visible));
    }


    function showHomeScreen() {
        currentSeat = null;

        setVisibility(homeScreen, true);
        setVisibility(mapScreen, false);

        closeModal(manualModal);
        closeModal(helpModal);

        if (seatInput) {
            seatInput.value = "";
        }

        clearInputError();

        if (seatHeading) seatHeading.textContent = "";
        if (seatSummary) seatSummary.textContent = "";
        if (routeText) routeText.textContent = "";
        if (seatMap) seatMap.innerHTML = "";
    }


    function showMapScreen() {
        setVisibility(homeScreen, false);
        setVisibility(mapScreen, true);
    }


    // ------------------------------------------
    // 6. TOAST NOTIFICATIONS
    // ------------------------------------------

    function showToast(messageKey) {
        if (!toast) return;

        const t = translations[currentLanguage];

        activeToastKey = messageKey;
        toast.textContent = t[messageKey] || messageKey;

        toast.hidden = false;
        toast.classList.add("show");

        clearTimeout(toastTimeout);

        toastTimeout = setTimeout(() => {
            toast.classList.remove("show");
            toast.hidden = true;
            activeToastKey = null;
        }, 3000);
    }


    // ------------------------------------------
    // 7. MODAL MANAGEMENT
    // ------------------------------------------

    function openModal(modal) {
        if (!modal) return;

        modal.hidden = false;
        modal.setAttribute("aria-hidden", "false");
    }


    function closeModal(modal) {
        if (!modal) return;

        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
    }


    if (manualOpen) {
        manualOpen.addEventListener("click", () => {
            clearInputError();
            openModal(manualModal);

            setTimeout(() => {
                if (seatInput && manualModal && !manualModal.hidden) {
                    seatInput.focus();
                }
            }, 100);
        });
    }


    if (helpOpen) {
        helpOpen.addEventListener("click", () => {
            openModal(helpModal);
        });
    }


    if (manualCancel) {
        manualCancel.addEventListener("click", () => {
            closeModal(manualModal);
            clearInputError();

            if (seatInput) {
                seatInput.value = "";
            }
        });
    }


    if (helpClose) {
        helpClose.addEventListener("click", () => {
            closeModal(helpModal);
        });
    }


    [manualModal, helpModal].forEach(modal => {
        if (!modal) return;

        modal.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal(modal);
                clearInputError();
            }
        });
    });


    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeModal(manualModal);
            closeModal(helpModal);
            clearInputError();
        }
    });


    // ------------------------------------------
    // 8. SEAT INFORMATION
    // ------------------------------------------

    function updateSeatInformation(seat) {
        const t = translations[currentLanguage];

        if (seatHeading) {
            seatHeading.textContent = `${t.yourSeat}: ${seat}`;
        }

        if (seatSummary) {
            seatSummary.textContent = t.directions(seat);
        }

        if (routeText) {
            routeText.textContent = t.routeExplanation;
        }
    }


    // ------------------------------------------
    // 9. SEATING MAP AND ROUTE
    // ------------------------------------------

    function renderSeatMap(seat) {
        if (!seatMap || !seat) return;

        const t = translations[currentLanguage];

        seat = String(seat).trim().toUpperCase();

        if (!/^[ABC][1-4]$/.test(seat)) return;

        const row = seat[0];
        const column = Number(seat[1]);

        const width = 900;
        const height = 650;

        const seatWidth = 110;
        const seatHeight = 74;

        const seatX = {
            1: 180,
            2: 330,
            3: 480,
            4: 630
        };

        const seatY = {
            A: 198,
            B: 333,
            C: 468
        };

        const rowCenter = {
            A: 235,
            B: 370,
            C: 505
        };

        const targetY = rowCenter[row];

        const entranceX = 460;
        const entranceY = 575;

        let routePath = "";
        let endX = 0;

        if (column === 1) {
            endX = seatX[1];

            routePath = `
                M ${entranceX} ${entranceY}
                L ${entranceX} 130
                L 100 130
                L 100 ${targetY}
                L ${endX} ${targetY}
            `;
        } else if (column === 2) {
            endX = seatX[2] + seatWidth;

            routePath = `
                M ${entranceX} ${entranceY}
                L ${entranceX} ${targetY}
                L ${endX} ${targetY}
            `;
        } else if (column === 3) {
            endX = seatX[3];

            routePath = `
                M ${entranceX} ${entranceY}
                L ${entranceX} ${targetY}
                L ${endX} ${targetY}
            `;
        } else {
            endX = seatX[4] + seatWidth;

            routePath = `
                M ${entranceX} ${entranceY}
                L ${entranceX} 130
                L 800 130
                L 800 ${targetY}
                L ${endX} ${targetY}
            `;
        }


        const svg = `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 ${width} ${height}"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="${t.seatingPlan}, ${t.yourSeat}: ${seat}"
            style="
                display: block;
                width: 100%;
                height: auto;
                max-width: 100%;
            "
        >

            <defs>
                <filter
                    id="seatShadow"
                    x="-10%"
                    y="-10%"
                    width="120%"
                    height="120%"
                >
                    <feDropShadow
                        dx="0"
                        dy="2"
                        stdDeviation="2"
                        flood-color="#294776"
                        flood-opacity="0.08"
                    />
                </filter>
            </defs>


            <!-- MAP BACKGROUND -->
            <rect
                x="20"
                y="10"
                width="860"
                height="620"
                rx="30"
                fill="#eef5f9"
            />


            <!-- STAGE -->
            <rect
                x="125"
                y="35"
                width="650"
                height="68"
                rx="17"
                fill="#294776"
            />

            <text
                x="450"
                y="78"
                text-anchor="middle"
                font-size="26"
                font-weight="800"
                letter-spacing="3"
                fill="#ffffff"
            >
                ${t.stage}
            </text>


            <!-- COLUMN NUMBERS -->
            ${[1, 2, 3, 4].map(col => `
                <text
                    x="${seatX[col] + seatWidth / 2}"
                    y="175"
                    text-anchor="middle"
                    font-size="23"
                    font-weight="700"
                    fill="#7c91aa"
                >
                    ${col}
                </text>
            `).join("")}


            <!-- ROUTE LINE -->
            <path
                d="${routePath}"
                fill="none"
                stroke="#3869b5"
                stroke-width="8"
                stroke-dasharray="13 13"
                stroke-linecap="round"
                stroke-linejoin="round"
            />


            <!-- SEATS -->
            ${["A", "B", "C"].map(r =>
                [1, 2, 3, 4].map(c => {
                    const isTarget = r === row && c === column;

                    return `
                        <g>
                            <rect
                                x="${seatX[c]}"
                                y="${seatY[r]}"
                                width="${seatWidth}"
                                height="${seatHeight}"
                                rx="15"
                                fill="${isTarget ? "#f5c44e" : "#ffffff"}"
                                stroke="${isTarget ? "#294776" : "#a5b8cb"}"
                                stroke-width="${isTarget ? "4" : "2.5"}"
                                filter="url(#seatShadow)"
                            />

                            <text
                                x="${seatX[c] + seatWidth / 2}"
                                y="${seatY[r] + 46}"
                                text-anchor="middle"
                                font-size="26"
                                font-weight="800"
                                fill="#294776"
                            >
                                ${r}${c}
                            </text>
                        </g>
                    `;
                }).join("")
            ).join("")}


            <!-- ROW LETTERS -->
            ${["A", "B", "C"].map(r => `
                <text
                    x="135"
                    y="${rowCenter[r] + 8}"
                    text-anchor="middle"
                    font-size="25"
                    font-weight="800"
                    fill="#7c91aa"
                >
                    ${r}
                </text>
            `).join("")}


            <!-- ROUTE END POINT -->
            <circle
                cx="${endX}"
                cy="${targetY}"
                r="7"
                fill="#3869b5"
                stroke="#ffffff"
                stroke-width="3"
            />


            <!-- ENTRANCE START POINT -->
            <circle
                cx="${entranceX}"
                cy="${entranceY}"
                r="12"
                fill="#79b989"
                stroke="#ffffff"
                stroke-width="4"
            />


            <!-- ENTRANCE LABEL -->
            <text
                x="${entranceX}"
                y="625"
                text-anchor="middle"
                font-size="23"
                font-weight="800"
                letter-spacing="2.5"
                fill="#294776"
            >
                ${t.entrance}
            </text>

        </svg>
        `;

        seatMap.innerHTML = svg;

        seatMap.setAttribute(
            "aria-label",
            `${t.seatingPlan}, ${t.yourSeat}: ${seat}`
        );
    }


    // ------------------------------------------
    // 10. SHOW SELECTED SEAT
    // ------------------------------------------

    function showSeat(seat, messageKey = "scanSuccess") {
        if (!seat) return false;

        seat = String(seat).trim().toUpperCase();

        if (!/^[ABC][1-4]$/.test(seat)) {
            showInputError();
            return false;
        }

        currentSeat = seat;

        clearInputError();

        closeModal(manualModal);
        closeModal(helpModal);

        updateSeatInformation(seat);
        renderSeatMap(seat);
        showMapScreen();

        if (seatInput) {
            seatInput.value = "";
        }

        showToast(messageKey);

        return true;
    }


    // ------------------------------------------
    // 11. RFID READER / HOST CONNECTION
    // ------------------------------------------

    function loadDismissedTicket() {
        try {
            lastDismissedTicketAt =
                sessionStorage.getItem(DISMISSED_TICKET_KEY);
        } catch (error) {
            lastDismissedTicketAt = null;
        }
    }


    function saveDismissedTicket(timestamp) {
        try {
            if (timestamp === null || timestamp === undefined) {
                sessionStorage.removeItem(DISMISSED_TICKET_KEY);
            } else {
                sessionStorage.setItem(
                    DISMISSED_TICKET_KEY,
                    String(timestamp)
                );
            }
        } catch (error) {
            // The kiosk still works if sessionStorage is unavailable.
        }
    }


    function getTicketTimestamp(ticket) {
        if (!ticket || ticket.at === null || ticket.at === undefined) {
            return null;
        }

        return String(ticket.at);
    }


    function updateReaderStatus(reader, notify = true) {
        const online = Boolean(reader && reader.online === true);
        const ready = online && reader.ready === true;

        let status = "offline";
        let accessibleMessage = translations[currentLanguage].readerOfflineMessage;

        if (online && ready) {
            status = "ready";
            accessibleMessage = translations[currentLanguage].scanHint;
        } else if (online) {
            status = "not-ready";
            accessibleMessage = translations[currentLanguage].readerNotReadyMessage;
        }

        if (scanButton) {
            scanButton.dataset.readerStatus = status;
            scanButton.setAttribute("aria-label", accessibleMessage);
            scanButton.title = accessibleMessage;
        }

        if (notify && status !== lastReaderStatus) {
            if (status === "offline") {
                showToast("readerOfflineMessage");
            } else if (status === "not-ready") {
                showToast("readerNotReadyMessage");
            } else if (status === "ready" && lastReaderStatus !== null &&
                       lastReaderStatus !== "unavailable") {
                showToast("readerReadyMessage");
            }
        }

        lastReaderStatus = status;

        return { online, ready };
    }


    function handleHostConnected() {
        const wasKnown = hostStatusKnown;
        const wasAvailable = hostAvailable;

        hostAvailable = true;
        hostStatusKnown = true;

        if (wasKnown && !wasAvailable) {
            showToast("hostRestoredMessage");
        }
    }


    function handleHostUnavailable() {
        const shouldNotify = !hostStatusKnown || hostAvailable;

        hostAvailable = false;
        hostStatusKnown = true;
        lastReaderStatus = "unavailable";

        if (scanButton) {
            const message = translations[currentLanguage].hostUnavailableMessage;
            scanButton.dataset.readerStatus = "unavailable";
            scanButton.setAttribute("aria-label", message);
            scanButton.title = message;
        }

        if (shouldNotify) {
            showToast("hostUnavailableMessage");
        }

        // Do not clear an already displayed seat if the connection drops.
        // The visitor should still be able to follow and print the map.
    }


    function handleHostTicket(state, readerStatus) {
        const ticket = state.ticket;
        const timestamp = getTicketTimestamp(ticket);

        if (timestamp === null) {
            return;
        }

        // A ticket is handled only once, even though the browser polls repeatedly.
        if (timestamp === lastHandledTicketAt ||
            timestamp === lastDismissedTicketAt) {
            return;
        }

        // Do not show a ticket unless the reader is currently online and ready.
        if (!readerStatus.online || !readerStatus.ready) {
            return;
        }

        lastHandledTicketAt = timestamp;
        currentTicketAt = timestamp;

        const seat = ticket.seat
            ? String(ticket.seat).trim().toUpperCase()
            : "";

        if (ticket.known === true && /^[ABC][1-4]$/.test(seat)) {
            showSeat(seat, "scanSuccess");
        } else {
            // An unknown ticket must never leave the previous visitor's route visible.
            showHomeScreen();
            showToast("unknownTicketMessage");
        }
    }


    async function fetchHostState() {
        const controller = new AbortController();

        const timeoutId = window.setTimeout(() => {
            controller.abort();
        }, HOST_REQUEST_TIMEOUT);

        try {
            const response = await fetch(HOST_STATE_URL, {
                method: "GET",
                cache: "no-store",
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error("The host returned an error.");
            }

            const state = await response.json();

            if (!state || typeof state !== "object" || !state.reader) {
                throw new Error("The host returned an invalid state.");
            }

            return state;
        } finally {
            window.clearTimeout(timeoutId);
        }
    }


    async function pollHostState() {
        if (hostPollInProgress) {
            return;
        }

        hostPollInProgress = true;

        try {
            const state = await fetchHostState();

            handleHostConnected();

            const readerStatus = updateReaderStatus(state.reader);
            handleHostTicket(state, readerStatus);

        } catch (error) {
            handleHostUnavailable();

            if (error.name !== "AbortError") {
                console.warn("Could not read the kiosk host state:", error);
            }

        } finally {
            hostPollInProgress = false;

            hostPollTimer = window.setTimeout(
                pollHostState,
                HOST_POLL_INTERVAL
            );
        }
    }


    function startHostPolling() {
        if (hostPollTimer !== null) {
            window.clearTimeout(hostPollTimer);
        }

        loadDismissedTicket();
        pollHostState();
    }


    if (scanButton) {
        scanButton.type = "button";

        // Clicking the reader illustration does not simulate a ticket scan.
        // The RFID reader sends the ticket automatically when a card is detected.
        scanButton.addEventListener("click", () => {
            if (!hostAvailable) {
                showToast("hostUnavailableMessage");
            } else if (lastReaderStatus === "offline") {
                showToast("readerOfflineMessage");
            } else if (lastReaderStatus === "not-ready") {
                showToast("readerNotReadyMessage");
            } else {
                showToast("scanHintMessage");
            }
        });
    }


    // ------------------------------------------
    // 12. MANUAL SEAT ENTRY
    // ------------------------------------------

    function showInputError() {
        const t = translations[currentLanguage];

        if (inputError) {
            inputError.textContent = t.invalidSeat;
            inputError.hidden = false;
        }

        if (seatInput) {
            seatInput.classList.add("input-error");
            seatInput.setAttribute("aria-invalid", "true");
            seatInput.focus();
        }
    }


    function clearInputError() {
        if (inputError) {
            inputError.textContent = "";
            inputError.hidden = true;
        }

        if (seatInput) {
            seatInput.classList.remove("input-error");
            seatInput.removeAttribute("aria-invalid");
        }
    }


    if (seatInput) {
        seatInput.addEventListener("input", () => {
            clearInputError();
            seatInput.value = seatInput.value.toUpperCase();
        });
    }


    if (manualForm) {
        manualForm.addEventListener("submit", event => {
            event.preventDefault();

            const seat = seatInput
                ? seatInput.value.trim().toUpperCase()
                : "";

            if (!/^[ABC][1-4]$/.test(seat)) {
                showInputError();
                return;
            }

            showSeat(seat, "manualSuccess");
        });
    }


    // ------------------------------------------
    // 13. PRINT MAP
    // ------------------------------------------

    if (printButton) {
        printButton.addEventListener("click", () => {
            if (!currentSeat) return;

            showToast("printMessage");
            window.print();
        });
    }


    // ------------------------------------------
    // 14. NEW TICKET
    // ------------------------------------------

    if (newTicketButton) {
        newTicketButton.addEventListener("click", () => {
            // Remember which RFID scan was cleared. The server may keep the
            // latest ticket in its state for a few more seconds.
            if (currentTicketAt !== null) {
                lastDismissedTicketAt = currentTicketAt;
                saveDismissedTicket(currentTicketAt);
            }

            currentTicketAt = null;

            showHomeScreen();
            showToast("newTicketMessage");
        });
    }


    // ------------------------------------------
    // 15. LANGUAGE BUTTONS
    // ------------------------------------------

    document.querySelectorAll("[data-lang]").forEach(button => {
        button.addEventListener("click", () => {
            changeLanguage(button.dataset.lang);
        });
    });


    // ------------------------------------------
    // 16. INITIALIZATION
    // ------------------------------------------

    function init() {
        showHomeScreen();

        closeModal(manualModal);
        closeModal(helpModal);

        if (scanButton) scanButton.type = "button";
        if (manualOpen) manualOpen.type = "button";
        if (helpOpen) helpOpen.type = "button";

        let savedLanguage = "en";

        try {
            savedLanguage =
                localStorage.getItem("ticketKioskLanguage") || "en";
        } catch (error) {
            savedLanguage = "en";
        }

        changeLanguage(savedLanguage, false);

        // Connect the interface to the Node.js host and begin checking
        // for RFID scans and reader status.
        startHostPolling();

        console.log("Ticket Guidance Kiosk initialized successfully.");
    }


    // ------------------------------------------
    // 17. GLOBAL FUNCTIONS
    // ------------------------------------------

    window.showSeat = showSeat;
    window.renderSeatMap = renderSeatMap;
    window.changeLanguage = changeLanguage;
    window.setLanguage = changeLanguage;
    window.showHomeScreen = showHomeScreen;


    // ------------------------------------------
    // 18. START APPLICATION
    // ------------------------------------------

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();