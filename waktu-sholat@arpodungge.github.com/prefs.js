import Adw from 'gi://Adw';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {CITIES} from './Cities.js';

// Entri pertama di daftar kota, terpilih bila koordinat bukan milik kota mana pun
const MANUAL_LABEL = 'Koordinat manual';

export default class WaktuSholatPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const cityRow = this._createCityRow();
        const latitudeRow = this._createNumberRow('Lintang',
            'Latitude, negatif untuk lintang selatan', 90, 4, 0.01);
        const longitudeRow = this._createNumberRow('Bujur',
            'Longitude, negatif untuk bujur barat', 180, 4, 0.01);
        const timezoneRow = this._createNumberRow('Zona waktu',
            'Selisih jam dari UTC: WIB 7, WITA 8, WIT 9', 14, 2, 0.5);
        const numberRows = [latitudeRow, longitudeRow, timezoneRow];

        const cityGroup = new Adw.PreferencesGroup({title: 'Kota'});
        cityGroup.add(cityRow);

        const coordinateGroup = new Adw.PreferencesGroup({
            title: 'Koordinat',
            description: 'Terisi otomatis saat memilih kota. Ubah bila lokasi tidak ada di daftar.',
        });
        numberRows.forEach(row => coordinateGroup.add(row));

        const page = new Adw.PreferencesPage();
        page.add(cityGroup);
        page.add(coordinateGroup);
        window.add(page);

        // Mencegah perubahan dari showLocation() tersimpan lagi sebagai pilihan pengguna
        let isShowing = false;

        const showLocation = () => {
            const location = settings.get_value('location').deepUnpack();
            const cityIndex = CITIES.findIndex(([, , ...cityLocation]) =>
                cityLocation.every((value, i) => value === location[i]));

            isShowing = true;
            numberRows.forEach((row, i) => (row.value = location[i]));
            cityRow.selected = cityIndex + 1; // 0 = MANUAL_LABEL
            isShowing = false;
        };

        const saveLocation = location => {
            if (!isShowing)
                settings.set_value('location', new GLib.Variant('(ddd)', location));
        };

        cityRow.connect('notify::selected', () => {
            const city = CITIES[cityRow.selected - 1];
            if (city)
                saveLocation(city.slice(2));
        });
        numberRows.forEach(row => row.connect('notify::value',
            () => saveLocation(numberRows.map(({value}) => value))));

        settings.connect('changed::location', showLocation);
        showLocation();
    }

    _createCityRow() {
        const cityLabels = CITIES.map(([name, province]) => `${name}, ${province}`);
        const row = new Adw.ComboRow({
            title: 'Kota/Kabupaten',
            model: Gtk.StringList.new([MANUAL_LABEL, ...cityLabels]),
            expression: Gtk.PropertyExpression.new(Gtk.StringObject, null, 'string'),
            enable_search: true,
        });

        // Baru ada di GNOME 47; sebelumnya hanya mencari dari awal nama
        if ('search_match_mode' in row)
            row.search_match_mode = Gtk.StringFilterMatchMode.SUBSTRING;

        return row;
    }

    _createNumberRow(title, subtitle, limit, digits, step) {
        return new Adw.SpinRow({
            title,
            subtitle,
            digits,
            adjustment: new Gtk.Adjustment({
                lower: -limit,
                upper: limit,
                step_increment: step,
                page_increment: step * 10,
            }),
        });
    }
}
