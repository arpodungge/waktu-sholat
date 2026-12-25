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
- Compile schema pengaturan: `glib-compile-schemas ~/.local/share/gnome-shell/extensions/waktu-sholat@arpodungge.github.com/schemas`
- Logout lalu login kembali (di X11 cukup tekan alt-F2, ketik r lalu enter)
- Aktifkan dengan `gnome-extensions enable waktu-sholat@arpodungge.github.com` atau melalui aplikasi Extensions

**Membuat paket zip untuk extensions.gnome.org :**
```bash
cd waktu-sholat@arpodungge.github.com
gnome-extensions pack --force --extra-source=PrayTimes.js --extra-source=HijriCalendarKuwaiti.js --extra-source=Cities.js --extra-source=Times.js
```

**Lokasi**  
Klik **Pengaturan** di menu (atau buka melalui aplikasi Extensions), lalu:
- pilih kota/kabupaten dari daftar (bisa dicari), atau
- isi sendiri lintang, bujur, dan zona waktu

Lokasi bawaan adalah Jakarta. Waktu sholat dan hitung mundur mengikuti jam di lokasi yang dipilih.

**Penyesuaian waktu**  
Di tab **Penyesuaian** setiap waktu bisa digeser -30 sampai +30 menit, misalnya agar sama dengan jadwal masjid setempat. Bawaannya +2 menit untuk lima waktu sholat, dan 0 untuk Imsak dan Terbit.

**Konfigurasi lain**  
untuk konfigurasi lainnya silahkan edit file extension.js

```javascript
// Konfigurasi
// Lokasi dan penyesuaian waktu diatur di jendela pengaturan (prefs.js)
const ELEVATION = 10; // meter
const TIME_FORMAT = '24h';
const PRAYER_METHOD = 'Indonesia';
```

**Sumber data**  
Daftar kota: [GeoNames](https://www.geonames.org), lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
