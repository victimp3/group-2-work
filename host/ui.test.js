
// Test the real external browser script with a small DOM substitute.
// The live-browser check can remain documented separately in docs/test-log.md.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ELEMENT_IDS = [
    'homeScreen',
    'mapScreen',
    'scanButton',
    'manualOpen',
    'helpOpen',
    'manualModal',
    'helpModal',
    'manualForm',
    'seatInput',
    'inputError',
    'manualCancel',
    'helpClose',
    'printButton',
    'newTicketButton',
    'seatMap',
    'seatHeading',
    'seatSummary',
    'routeText',
    'toast'
];

function createElement(id) {
    const attributes = {};
    const classes = new Set();
    const handlers = new Map();

    const element = {
        id,
        textContent: '',
        innerHTML: '',
        value: '',
        placeholder: '',
        title: '',
        hidden: false,
        dataset: {},
        attributes,
        handlers,
        focused: false,

        classList: {
            add(name) {
                classes.add(name);
            },
            remove(name) {
                classes.delete(name);
            },
            contains(name) {
                return classes.has(name);
            },
            toggle(name, force) {
                if (force === undefined) {
                    if (classes.has(name)) {
                        classes.delete(name);
                        return false;
                    }
                    classes.add(name);
                    return true;
                }

                if (force) classes.add(name);
                else classes.delete(name);

                return Boolean(force);
            }
        },

        setAttribute(name, value) {
            attributes[name] = String(value);
        },

        getAttribute(name) {
            return Object.prototype.hasOwnProperty.call(attributes, name)
                ? attributes[name]
                : null;
        },

        removeAttribute(name) {
            delete attributes[name];
        },

        addEventListener(type, handler) {
            if (!handlers.has(type)) {
                handlers.set(type, []);
            }

            handlers.get(type).push(handler);
        },

        dispatch(type, event = {}) {
            const listeners = handlers.get(type) || [];

            const dispatchedEvent = {
                target: element,
                preventDefault() {},
                ...event
            };

            for (const handler of listeners) {
                handler(dispatchedEvent);
            }
        },

        focus() {
            this.focused = true;
        }
    };

    return element;
}

function page(initialResponses = []) {
    const elements = new Map(
        ELEMENT_IDS.map(id => [id, createElement(id)])
    );

    const documentHandlers = new Map();
    const timers = new Map();

    let nextTimerId = 0;

    const responses = [...initialResponses];

    const document = {
        readyState: 'loading',
        title: '',
        documentElement: { lang: 'en' },

        getElementById(id) {
            return elements.get(id) || null;
        },

        querySelectorAll() {
            return [];
        },

        querySelector() {
            return null;
        },

        addEventListener(type, handler) {
            if (!documentHandlers.has(type)) {
                documentHandlers.set(type, []);
            }

            documentHandlers.get(type).push(handler);
        },

        dispatch(type, event = {}) {
            for (const handler of documentHandlers.get(type) || []) {
                handler(event);
            }
        }
    };

    const window = {
        setTimeout(callback) {
            const id = ++nextTimerId;
            timers.set(id, callback);
            return id;
        },

        clearTimeout(id) {
            timers.delete(id);
        },

        print() {}
    };

    const storage = {
        getItem() {
            return null;
        },
        setItem() {},
        removeItem() {}
    };

    class FakeAbortController {
        constructor() {
            this.signal = {};
        }

        abort() {}
    }

    const context = vm.createContext({
        document,
        window,
        AbortController: FakeAbortController,

        fetch() {
            const response = responses.shift();

            if (response instanceof Error) {
                return Promise.reject(response);
            }

            if (response === undefined) {
                return Promise.reject(
                    new Error('No mock host response was queued.')
                );
            }

            return Promise.resolve({
                ok: true,
                json: async () => response
            });
        },

        localStorage: storage,
        sessionStorage: storage,

        setTimeout() {
            return 1;
        },

        clearTimeout() {},

        console: {
            log() {},
            warn() {},
            error() {}
        }
    });

    const script = fs.readFileSync(
        path.join(__dirname, 'script.js'),
        'utf8'
    );

    vm.runInContext(script, context, {
        filename: 'script.js'
    });

    return {
        context,
        window,
        document,

        get: id => elements.get(id),

        enqueue(response) {
            responses.push(response);
        },

        start() {
            document.dispatch('DOMContentLoaded');
        },

        async settle() {
            await new Promise(resolve => setImmediate(resolve));
        },

        async nextPoll() {
            const timer = timers.entries().next().value;

            assert.ok(
                timer,
                'Expected the host polling timer to be scheduled'
            );

            const [id, callback] = timer;

            timers.delete(id);
            callback();

            await new Promise(resolve => setImmediate(resolve));
        }
    };
}

function state(ticket = null, online = true, ready = true) {
    return {
        reader: { online, ready },
        ticket
    };
}

function known(at = 1, seat = 'A2') {
    return {
        at,
        known: true,
        seat
    };
}


// 1. KNOWN RFID TICKET

test(
    'a known RFID ticket displays the correct seat, directions and route',
    async () => {
        const app = page([state(known())]);

        app.start();
        await app.settle();

        assert.equal(app.get('homeScreen').hidden, true);
        assert.equal(app.get('mapScreen').hidden, false);

        assert.equal(
            app.get('seatHeading').textContent,
            'YOUR SEAT: A2'
        );

        assert.match(
            app.get('seatSummary').textContent,
            /Turn left to seat 2/
        );

        assert.match(
            app.get('routeText').textContent,
            /Follow the dotted line/
        );

        assert.match(
            app.get('seatMap').innerHTML,
            /fill="#f5c44e"/
        );

        assert.match(
            app.get('seatMap').innerHTML,
            /M 460 575[\s\S]*L 460 235[\s\S]*L 440 235/
        );
    }
);


// 2. DUPLICATE SCAN AND NEW TICKET

test(
    'the same RFID scan is ignored, clearing works, and a fresh scan is accepted',
    async () => {
        const app = page([
            state(known(1)),
            state(known(1)),
            state(known(1)),
            state(known(2, 'B3'))
        ]);

        app.start();
        await app.settle();

        assert.equal(
            app.get('seatHeading').textContent,
            'YOUR SEAT: A2'
        );

        await app.nextPoll();

        assert.equal(
            app.get('seatHeading').textContent,
            'YOUR SEAT: A2'
        );

        app.get('newTicketButton').dispatch('click');

        assert.equal(app.get('homeScreen').hidden, false);
        assert.equal(app.get('mapScreen').hidden, true);
        assert.equal(app.get('seatMap').innerHTML, '');

        await app.nextPoll();

        assert.equal(app.get('seatMap').innerHTML, '');

        await app.nextPoll();

        assert.equal(
            app.get('seatHeading').textContent,
            'YOUR SEAT: B3'
        );

        assert.equal(app.get('mapScreen').hidden, false);
    }
);


// 3. UNKNOWN TICKET

test(
    'an unknown ticket clears the previous visitor route',
    async () => {
        const app = page([
            state(known(1)),
            state({ at: 2, known: false })
        ]);

        app.start();
        await app.settle();

        assert.notEqual(app.get('seatMap').innerHTML, '');

        await app.nextPoll();

        assert.equal(app.get('homeScreen').hidden, false);
        assert.equal(app.get('mapScreen').hidden, true);
        assert.equal(app.get('seatMap').innerHTML, '');
        assert.equal(app.get('seatHeading').textContent, '');

        assert.match(
            app.get('toast').textContent,
            /not recognised/
        );
    }
);


// 4. READER OFFLINE / NOT READY

test(
    'reader offline or not ready updates its status without removing the current route',
    async () => {
        const app = page([
            state(known(1)),
            state(null, false, true),
            state(null, true, false)
        ]);

        app.start();
        await app.settle();

        const displayedMap = app.get('seatMap').innerHTML;

        assert.notEqual(displayedMap, '');

        await app.nextPoll();

        assert.equal(
            app.get('scanButton').dataset.readerStatus,
            'offline'
        );

        assert.equal(
            app.get('seatMap').innerHTML,
            displayedMap
        );

        await app.nextPoll();

        assert.equal(
            app.get('scanButton').dataset.readerStatus,
            'not-ready'
        );

        assert.equal(
            app.get('seatMap').innerHTML,
            displayedMap
        );
    }
);


// 5. HOST CONNECTION FAILURE

test(
    'a host connection failure keeps the displayed map available',
    async () => {
        const app = page([
            state(known()),
            new Error('Host connection failed')
        ]);

        app.start();
        await app.settle();

        const displayedMap = app.get('seatMap').innerHTML;

        assert.notEqual(displayedMap, '');

        await app.nextPoll();

        assert.equal(
            app.get('scanButton').dataset.readerStatus,
            'unavailable'
        );

        assert.equal(
            app.get('seatMap').innerHTML,
            displayedMap
        );

        assert.match(
            app.get('toast').textContent,
            /temporarily unavailable/
        );
    }
);


// 6. MANUAL SEAT ENTRY

test(
    'manual seat entry validates the input and displays a valid seat',
    () => {
        const app = page();

        const input = app.get('seatInput');

        let prevented = false;

        input.value = 'D5';

        app.get('manualForm').dispatch('submit', {
            preventDefault() {
                prevented = true;
            }
        });

        assert.equal(prevented, true);
        assert.equal(app.get('inputError').hidden, false);

        assert.equal(
            input.getAttribute('aria-invalid'),
            'true'
        );

        assert.equal(input.focused, true);
        assert.equal(app.get('seatMap').innerHTML, '');

        input.value = 'c1';

        app.get('manualForm').dispatch('submit');

        assert.equal(app.get('inputError').hidden, true);

        assert.equal(
            app.get('seatHeading').textContent,
            'YOUR SEAT: C1'
        );

        assert.equal(app.get('mapScreen').hidden, false);

        assert.match(
            app.get('seatMap').innerHTML,
            /M 460 575[\s\S]*L 460 130[\s\S]*L 100 130/
        );
    }
);


// 7. LANGUAGE CHANGE

test(
    'changing language updates the displayed seat information and map',
    () => {
        const app = page();

        app.window.showSeat('C1', 'manualSuccess');

        app.window.changeLanguage('ru', false);

        assert.equal(
            app.document.documentElement.lang,
            'ru'
        );

        assert.equal(
            app.get('seatHeading').textContent,
            'ВАШЕ МЕСТО: C1'
        );

        assert.match(
            app.get('seatSummary').textContent,
            /От входа следуйте/
        );

        assert.match(
            app.get('seatMap').innerHTML,
            /СХЕМА ЗАЛА/
        );
    }
);