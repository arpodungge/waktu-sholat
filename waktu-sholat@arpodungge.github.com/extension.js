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

// Konfigurasi
// Default latlon Jakarta : -6.1333, 106.75
const MY_LOCATION = [-6.1333, 106.75, 10];
const MY_TIMEZONE = +7;
const TIME_FORMAT = '24h';
const PRAYER_METHOD = 'Indonesia';

// Penyesuaian waktu sholat (menit)
const TUNE = {
    fajr: 2,    // Subuh
    dhuhr: 2,   // Zuhur
    asr: 2,     // Asar
    maghrib: 2, // Magrib
    isha: 2,    // Isya
};

const DAY_NAMES = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu'];
const MONTH_NAMES = ['Muharram', 'Shafar', "Rabi'ul Awwal", "Rabi'ul Akhir",
    'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban",
    'Ramadhan', 'Syawal', 'Zulqaidah', 'Zulhijjah'];

const TIME_NAMES = {
    imsak: 'Imsak',
    fajr: 'Subuh',
    sunrise: 'Terbit',
    dhuhr: 'Zuhur',
    asr: 'Asar',
    maghrib: 'Magrib',
    isha: 'Isya',
    midnight: 'Tengah Malam',
};

const PRAYER_IDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const SholatIndicator = GObject.registerClass(
class SholatIndicator extends PanelMenu.Button {
    _init() {
        super._init(0.5, 'Sholat');

        this._indicatorText = new St.Label({
            text: 'Sholat',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._indicatorText);

        this._prayTimes = new PrayTimes(PRAYER_METHOD);
        this._prayTimes.tune(TUNE);

        this._prayLabels = {};
        this._buildMenu();

        this._reloadPrayerTimes();
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60, () => {
            this._reloadPrayerTimes();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _buildMenu() {
        const dateMenuItem = new PopupMenu.PopupBaseMenuItem({
            reactive: false,
            can_focus: false,
        });
        this._hijriLabel = new St.Label({text: ''});
        dateMenuItem.add_child(new St.Bin({
            x_expand: true,
            x_align: Clutter.ActorAlign.CENTER,
            child: this._hijriLabel,
        }));
        this.menu.addMenuItem(dateMenuItem);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        for (const [prayerId, prayerName] of Object.entries(TIME_NAMES)) {
            const prayMenuItem = new PopupMenu.PopupMenuItem(prayerName, {
                reactive: false,
                can_focus: false,
            });
            const prayLabel = new St.Label();
            prayMenuItem.add_child(new St.Bin({
                x_expand: true,
                x_align: Clutter.ActorAlign.END,
                child: prayLabel,
            }));
            this.menu.addMenuItem(prayMenuItem);
            this._prayLabels[prayerId] = prayLabel;
        }
    }

    _reloadPrayerTimes() {
        const currentDate = new Date();
        const currentSeconds = currentDate.getHours() * 3600 +
            currentDate.getMinutes() * 60 + currentDate.getSeconds();

        const timesStr = this._prayTimes.getTimes(currentDate, MY_LOCATION, MY_TIMEZONE, 'auto', TIME_FORMAT);
        const timesFloat = this._prayTimes.getTimes(currentDate, MY_LOCATION, MY_TIMEZONE, 'auto', 'Float');

        for (const prayerId in TIME_NAMES)
            this._prayLabels[prayerId].text = timesStr[prayerId];

        const ishaSeconds = timesFloat.isha * 3600;
        let nearestPrayerId = null;
        let minDiffMinutes = Number.MAX_VALUE;
        let isTimeForPraying = false;

        for (const prayerId of PRAYER_IDS) {
            let prayerSeconds = timesFloat[prayerId] * 3600;

            // Setelah Isya, Subuh berikutnya adalah besok
            if (prayerId === 'fajr' && currentSeconds > ishaSeconds)
                prayerSeconds += 24 * 3600;

            const diffSeconds = prayerSeconds - currentSeconds;
            if (diffSeconds <= 0)
                continue;

            const diffMinutes = Math.floor(diffSeconds / 60);
            if (diffMinutes === 0) {
                isTimeForPraying = true;
                nearestPrayerId = prayerId;
                break;
            } else if (diffMinutes <= minDiffMinutes) {
                minDiffMinutes = diffMinutes;
                nearestPrayerId = prayerId;
            }
        }

        this._hijriLabel.text = this._formatHijriDate(KuwaitiCalendar());

        if (nearestPrayerId === null)
            return;

        const prayerName = TIME_NAMES[nearestPrayerId];
        if (isTimeForPraying) {
            Main.notify('Waktu Sholat', `Sudah masuk waktu sholat ${prayerName}`);
            this._indicatorText.text = `Sholat : ${prayerName}`;
        } else {
            this._indicatorText.text = `${prayerName}  -${this._formatRemainingTime(minDiffMinutes)}`;
        }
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
        if (this._timeoutId) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
        }
        super.destroy();
    }
});

export default class WaktuSholatExtension extends Extension {
    enable() {
        this._indicator = new SholatIndicator();
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
