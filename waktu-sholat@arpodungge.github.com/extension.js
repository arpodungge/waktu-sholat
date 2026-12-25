import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {PrayTimes} from './PrayTimes.js';
import {KuwaitiCalendar} from './HijriCalendarKuwaiti.js';
import {CITIES, findCityIndex} from './Cities.js';
import {TIME_NAMES, TUNABLE_IDS} from './Times.js';

// Konfigurasi
// Lokasi dan penyesuaian waktu diatur di jendela pengaturan (prefs.js)
const ELEVATION = 10; // meter
const TIME_FORMAT = '24h';
const PRAYER_METHOD = 'Indonesia';

const DAY_NAMES = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
const MONTH_NAMES = ['Muharram', 'Shafar', "Rabi'ul Awwal", "Rabi'ul Akhir",
    'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban",
    'Ramadhan', 'Syawal', 'Zulqaidah', 'Zulhijjah'];

const PRAYER_IDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

// Baris menu yang hanya untuk dibaca. Bukan reactive: false, karena tema GNOME
// membuatnya abu-abu seperti menu yang nonaktif
const READ_ONLY_PARAMS = {activate: false, can_focus: false};

const MINUTES_PER_DAY = 24 * 60;

// Pemberitahuan yang terlewat (laptop tidur, layar terkunci) tetap
// ditampilkan selama belum lewat sekian menit
const NOTIFY_GRACE_MINUTES = 10;

const MS_PER_MINUTE = 60 * 1000;

const SholatIndicator = GObject.registerClass(
class SholatIndicator extends PanelMenu.Button {
    _init(settings, onPrayerTime, onOpenSettings) {
        super._init(0.5, 'Sholat');

        this._settings = settings;
        this._onPrayerTime = onPrayerTime;

        this._indicatorText = new St.Label({
            text: 'Sholat',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._indicatorText);

        this._prayTimes = new PrayTimes(PRAYER_METHOD);

        this._prayLabels = {};
        this._buildMenu(onOpenSettings);

        this._settings.connectObject('changed', () => this._reloadPrayerTimes(), this);

        this._reloadPrayerTimes();
        this._scheduleReload();
    }

    // Dijadwalkan ulang setiap kali agar selalu tepat di pergantian menit
    _scheduleReload() {
        const delaySeconds = 60 - new Date().getSeconds();
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, delaySeconds, () => {
            this._scheduleReload();
            this._reloadPrayerTimes();
            return GLib.SOURCE_REMOVE;
        });
    }

    _buildMenu(onOpenSettings) {
        this._hijriLabel = this._addCenteredLabel();
        this._locationLabel = this._addCenteredLabel();
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        for (const [prayerId, prayerName] of Object.entries(TIME_NAMES)) {
            const prayMenuItem = new PopupMenu.PopupMenuItem(prayerName, READ_ONLY_PARAMS);
            const prayLabel = new St.Label();
            prayMenuItem.add_child(new St.Bin({
                x_expand: true,
                x_align: Clutter.ActorAlign.END,
                child: prayLabel,
            }));
            this._addReadOnlyItem(prayMenuItem);
            this._prayLabels[prayerId] = prayLabel;
        }

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Pengaturan', onOpenSettings, 'emblem-system-symbolic');
    }

    _addCenteredLabel() {
        const menuItem = new PopupMenu.PopupBaseMenuItem(READ_ONLY_PARAMS);
        const label = new St.Label({text: ''});
        menuItem.add_child(new St.Bin({
            x_expand: true,
            x_align: Clutter.ActorAlign.CENTER,
            child: label,
        }));
        this._addReadOnlyItem(menuItem);
        return label;
    }

    _addReadOnlyItem(menuItem) {
        // Tanpa ini baris tersorot saat dilewati mouse, seolah bisa diklik
        menuItem.track_hover = false;
        this.menu.addMenuItem(menuItem);
    }

    _reloadPrayerTimes() {
        const location = this._settings.get_value('location').deepUnpack();
        const [latitude, longitude, timezone] = location;
        const coordinates = [latitude, longitude, ELEVATION];
        this._prayTimes.tune(Object.fromEntries(
            TUNABLE_IDS.map(id => [id, this._settings.get_int(`tune-${id}`)])));

        // Tanggal dan jam di lokasi terpilih (dibaca sebagai UTC), bukan jam sistem
        const localDate = new Date(Date.now() + timezone * 60 * MS_PER_MINUTE);
        const currentMinutes = localDate.getUTCHours() * 60 + localDate.getUTCMinutes();
        const today = [localDate.getUTCFullYear(), localDate.getUTCMonth() + 1, localDate.getUTCDate()];

        const timesStr = this._prayTimes.getTimes(today, coordinates, timezone, 0, TIME_FORMAT);
        const timesFloat = this._prayTimes.getTimes(today, coordinates, timezone, 0, 'Float');

        for (const prayerId in TIME_NAMES)
            this._prayLabels[prayerId].text = timesStr[prayerId];

        let nearestPrayerId = null;
        let minDiffMinutes = Number.MAX_VALUE;
        let isTimeForPraying = false;

        for (const prayerId of PRAYER_IDS) {
            // Dibulatkan ke menit, sama dengan waktu yang tampil di menu
            let diffMinutes = Math.round(timesFloat[prayerId] * 60) - currentMinutes;

            if (diffMinutes <= 0 && diffMinutes > -NOTIFY_GRACE_MINUTES)
                this._onPrayerTime(prayerId);

            if (diffMinutes === 0) {
                isTimeForPraying = true;
                nearestPrayerId = prayerId;
                break;
            }

            // Sudah lewat, berikutnya adalah besok
            if (diffMinutes < 0)
                diffMinutes += MINUTES_PER_DAY;

            if (diffMinutes < minDiffMinutes) {
                minDiffMinutes = diffMinutes;
                nearestPrayerId = prayerId;
            }
        }

        this._hijriLabel.text = this._formatHijriDate(KuwaitiCalendar());
        this._locationLabel.text = CITIES[findCityIndex(location)]?.[0] ??
            `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

        if (nearestPrayerId === null)
            return;

        const prayerName = TIME_NAMES[nearestPrayerId];
        if (isTimeForPraying)
            this._indicatorText.text = `Sholat : ${prayerName}`;
        else
            this._indicatorText.text = `${prayerName}  -${this._formatRemainingTime(minDiffMinutes)}`;
    }

    _formatRemainingTime(diffMinutes) {
        const hours = Math.floor(diffMinutes / 60);
        const minutes = diffMinutes % 60;
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }

    _formatHijriDate(hijriDate) {
        return `${DAY_NAMES[hijriDate[4]]}, ${hijriDate[5]} ${MONTH_NAMES[hijriDate[6]]} ${hijriDate[7]} H`;
    }

    destroy() {
        this._settings.disconnectObject(this);
        if (this._timeoutId) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
        }
        super.destroy();
    }
});

export default class WaktuSholatExtension extends Extension {
    enable() {
        this._indicator = new SholatIndicator(this.getSettings(),
            prayerId => this._notifyPrayer(prayerId),
            () => this.openPreferences());
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }

    // _lastNotified sengaja tidak dihapus di disable(): layar kunci mematikan lalu
    // menghidupkan ekstensi, dan pemberitahuan yang sama tidak boleh berulang.
    // Dibandingkan dengan waktu, bukan tanggal, karena setelah pindah lokasi
    // sholat yang sama bisa masuk lagi pada jam yang lain
    _notifyPrayer(prayerId) {
        const now = Date.now();
        if (this._lastNotified?.prayerId === prayerId &&
            now - this._lastNotified.time < NOTIFY_GRACE_MINUTES * MS_PER_MINUTE)
            return;

        this._lastNotified = {prayerId, time: now};
        Main.notify('Waktu Sholat', `Sudah masuk waktu sholat ${TIME_NAMES[prayerId]}`);
    }
}
