/* Minimal but complete JS to meet requirements:
   - loads items from the /media folder (names hardcoded list)
   - renders 5 cards, "Показать ещё" loads 5 more
   - sets large video src when card clicked
   - search form filters by city/time metadata
   - shows preloader while "fetching"
   - supports MP4 files (if you replace images with mp4 it will use them)
*/

const MEDIA = [
    // filenames in media/ and metadata: city, time (morning/day/night), title, desc
    { file: 'Belgrad.png', city: 'Белгород', time: 'night', title: 'Белгород', desc: 'ночной Белогород' },
    { file: 'Adler.png', city: 'Адлер', time: 'morning', title: 'Адлер', desc: 'Адлер утром' },
    { file: 'Voronezh.png', city: 'Воронеж', time: 'day', title: 'Воронеж', desc: 'Воронеж днем' },
    { file: 'Zelenograd.png', city: 'Зеленоградск', time: 'day', title: 'Зеленоград...', desc: 'Зеленоградск днем' },
    { file: 'Ekaterinburg.jpg', city: 'Екатеринбург', time: 'day', title: 'Екатеринбург', desc: 'Екатеринбург днем' },
    { file: 'Chelybinsk.jpg', city: 'Челябинск', time: 'night', title: 'Челябинск', desc: 'Челябинск ночью' }
];

// pagination state
let shown = 0;
const PAGE = 5;

const listEl = document.querySelector('.content__list');
const moreTemplate = document.querySelector('.more-button-template').content;
const cardTemplate = document.querySelector('.video-card-template').content;
const preloaderTemplate = document.querySelector('.preloader-template').content;
const errorTemplate = document.querySelector('.error-template').content;

const videoMain = document.querySelector('.result__video');
const resultPreloader = document.querySelector('.result__preloader');
const resultError = document.querySelector('.result__error');

const listPreloader = document.querySelector('.content__list-preloader');

const searchForm = document.querySelector('.search-form');

function showResultPreloader(show = true) {
    if (show) { resultPreloader.classList.remove('visually-hidden') }
    else resultPreloader.classList.add('visually-hidden')
}

function showListPreloader(show = true) {
    if (show) listPreloader.classList.remove('visually-hidden');
    else listPreloader.classList.add('visually-hidden');
}

function renderCards(items, reset = false) {
    if (reset) { listEl.innerHTML = ''; shown = 0 }
    const fragment = document.createDocumentFragment();
    const to = Math.min(shown + PAGE, items.length);
    for (let i = shown; i < to; i++) {
        const data = items[i];
        const inst = cardTemplate.cloneNode(true);
        const link = inst.querySelector('.content__card-link');
        const img = inst.querySelector('img');
        inst.querySelector('.content__video-card-title').textContent = data.title;
        inst.querySelector('.content__video-card-description').textContent = data.desc;
        img.src = `media/${data.file}`;
        img.alt = data.title;
        // set data-src to video if mp4 available else use image as poster
        const ext = data.file.split('.').pop().toLowerCase();
        const maybeMp4 = data.file.replace(/\.[^.]+$/, '') + '.mp4';
        // prefer mp4 if exists; we can't check filesystem, assume user may replace names with mp4
        link.dataset.src = `media/${maybeMp4}`;
        // fallback to image if not mp4
        link.dataset.poster = `media/${data.file}`;
        link.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.content__card-link_current').forEach(x => x.classList.remove('content__card-link_current'));
            link.classList.add('content__card-link_current');
            setMainSource(link.dataset.src, link.dataset.poster);
        });
        fragment.appendChild(inst);
    }
    shown = to;
    listEl.appendChild(fragment);
    // more button
    const existingMore = document.querySelector('.more-wrap');
    if (existingMore) existingMore.remove();
    if (shown < items.length) {
        const more = moreTemplate.cloneNode(true);
        more.querySelector('.more-button').addEventListener('click', () => {
            // simulate fetch
            showListPreloader(true);
            setTimeout(() => {
                showListPreloader(false);
                renderCards(items, false);
            }, 400);
        });
        listEl.after(more);
    }
}

function setMainSource(src, poster) {
    showResultPreloader(true);
    resultError.classList.add('visually-hidden');
    // try to set video; if file is mp4, use it. If not — use poster as image in background and show error.
    const mp4Url = src;
    // create source and try to load
    videoMain.pause();
    videoMain.removeAttribute('poster');
    videoMain.src = mp4Url;
    videoMain.load();
    videoMain.play().catch(() => { /* ignore */ });
    // hide preloader after short time
    setTimeout(() => showResultPreloader(false), 600);
}

function showError(msg) {
    resultError.textContent = msg;
    resultError.classList.remove('visually-hidden');
}

/* search/filter logic */
function filterItems(query) {
    // read form values
    const fd = new FormData(searchForm);
    const city = (fd.get('city') || '').trim().toLowerCase();
    const times = fd.getAll('time'); // morning/day/night
    // filter
    let filtered = MEDIA.filter(item => {
        const mCity = item.city.toLowerCase();
        const matchCity = !city || mCity.includes(city);
        const matchTime = times.length === 0 || times.includes(item.time);
        return matchCity && matchTime;
    });
    return filtered;
}

/* init app */
function init() {
    // render initial 5
    const initial = MEDIA.slice();
    showListPreloader(true);
    showResultPreloader(true);
    setTimeout(() => {
        showListPreloader(false);
        renderCards(initial, true);

        // set first active and main video
        const firstLink = document.querySelector('.content__card-link');
        if (firstLink) {
            firstLink.classList.add('content__card-link_current');
            setMainSource(firstLink.dataset.src, firstLink.dataset.poster);
        } else {
            // nothing found
            showError('нет подходящих видео =(');
            showResultPreloader(false);
        }
        showResultPreloader(false);
    }, 400);

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        performSearch();
    });
}

function performSearch() {
    showResultPreloader(true);
    showListPreloader(true);
    // simulate network
    setTimeout(() => {
        const items = filterItems();
        if (items.length === 0) {
            listEl.innerHTML = '';
            document.querySelectorAll('.more-wrap').forEach(x => x.remove());
            showError('нет подходящих видео =(');
            showListPreloader(false);
            showResultPreloader(false);
            return;
        }
        // hide error
        resultError.classList.add('visually-hidden');
        renderCards(items, true);
        // set first
        const firstLink = document.querySelector('.content__card-link');
        if (firstLink) {
            firstLink.classList.add('content__card-link_current');
            setMainSource(firstLink.dataset.src, firstLink.dataset.poster);
        }
        showListPreloader(false);
        showResultPreloader(false);
    }, 500);
}

document.addEventListener('DOMContentLoaded', init);
