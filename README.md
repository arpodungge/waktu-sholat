**Waktu Sholat - Gnome Shell Extention**

Versi sederhana dari [fahrinh azan-gnome-shell-extension](https://github.com/fahrinh/azan-gnome-shell-extension)

Disesuaikan untuk wilayah Indonesia :
- Subuh saat Matahari berada pada sudut -20° di bawah horizon Timur
- Isya' saat Matahari berada pada sudut -18° di bawah horizon Barat

**Requirement**

gnome-shell versi 45, 46, 47, 48, 49, 50, 51

untuk gnome-shell versi 40 - 43 pakai versi 2 (commit `c6c31da`)  
untuk gnome-shell versi 3.6 pakai yang v1.0.0


**Install :**  
untuk lebih mudah nya dapat melakukan instalasi dari https://extensions.gnome.org/extension/4036/waktu-sholat,  
untuk manual install sbb:  
- Copy folder waktu-sholat@arpodungge.github.com ke ~/.local/share/gnome-shell/extensions
- Logout lalu login kembali (di X11 cukup tekan alt-F2, ketik r lalu enter)
- Aktifkan dengan `gnome-extensions enable waktu-sholat@arpodungge.github.com` atau melalui aplikasi Extensions

**Membuat paket zip untuk extensions.gnome.org :**
```bash
cd waktu-sholat@arpodungge.github.com
gnome-extensions pack --force --extra-source=PrayTimes.js --extra-source=HijriCalendarKuwaiti.js
```

**Catatan**  
Dalam versi ini tidak disertakan ui untuk konfigurasi  
untuk melakukan konfigurasi silahkan edit file extension.js

```javascript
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
```
