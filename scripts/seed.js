require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/model/User');
const Category = require('../src/model/Category');
const Item = require('../src/model/Item');

const data = {
  Elektronik: [
    ['Proyektor Epson EB-X06', 'Proyektor untuk presentasi di kelas dan aula', 4, 'good'],
    ['Laptop Asus Vivobook 14', 'Laptop untuk kegiatan belajar dan lomba', 10, 'good'],
    ['Speaker Portable Bluetooth', 'Speaker portabel untuk kegiatan outdoor', 6, 'minor_damage'],
    ['Kamera DSLR Canon EOS 1500D', 'Kamera untuk dokumentasi kegiatan sekolah', 3, 'good'],
    ['Kabel Roll Listrik 10 Meter', 'Kabel roll 4 lubang dengan pengaman', 12, 'good']
  ],
  'Alat Tulis': [
    ['Spidol Whiteboard Snowman', 'Spidol papan tulis warna hitam', 40, 'good'],
    ['Penggaris Besi 50 cm', 'Penggaris besi untuk pelajaran menggambar', 25, 'good'],
    ['Stapler Besar Max HD-50', 'Stapler besar untuk keperluan administrasi', 8, 'good'],
    ['Kalkulator Scientific Casio fx-350', 'Kalkulator untuk pelajaran matematika dan fisika', 30, 'minor_damage'],
    ['Penghapus Papan Tulis Magnet', 'Penghapus papan tulis dengan magnet', 15, 'good']
  ],
  Perabot: [
    ['Kursi Lipat Chitose', 'Kursi lipat untuk acara dan rapat', 50, 'good'],
    ['Meja Lipat Serbaguna', 'Meja lipat ukuran 120x60 cm', 20, 'good'],
    ['Rak Buku Besi 5 Susun', 'Rak buku besi untuk perpustakaan', 5, 'minor_damage'],
    ['Whiteboard Standing Beroda', 'Papan tulis berdiri dengan roda', 6, 'good'],
    ['Karpet Lantai Ruang Kelas', 'Karpet untuk kegiatan belajar lesehan', 9, 'major_damage']
  ],
  Olahraga: [
    ['Bola Basket Molten GG7X', 'Bola basket ukuran 7', 10, 'good'],
    ['Bola Voli Mikasa V200W', 'Bola voli untuk latihan dan pertandingan', 12, 'good'],
    ['Raket Badminton Yonex Astrox', 'Raket badminton untuk ekstrakurikuler', 16, 'minor_damage'],
    ['Matras Senam Lantai', 'Matras senam ketebalan 5 cm', 14, 'good'],
    ['Bola Sepak Adidas No. 5', 'Bola sepak ukuran 5', 8, 'good']
  ]
};

(async () => {
  await connectDB();

  // Admin (diperlukan karena registrasi publik hanya menghasilkan role "user")
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@sekolah.sch.id').toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = new User({
      name: process.env.ADMIN_NAME || 'Admin Sekolah',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || 'Admin123!',
      role: 'admin'
    });
    admin.created_by = admin.updated_by = 'system';
    await admin.save();
    console.log(`Admin dibuat: ${adminEmail}`);
  } else {
    console.log(`Admin sudah ada: ${adminEmail}`);
  }

  for (const [categoryName, items] of Object.entries(data)) {
    let category = await Category.findOne({ name: categoryName, archived: false });
    if (!category) {
      category = await Category.create({
        name: categoryName,
        description: `Kategori ${categoryName}`,
        created_by: 'system',
        updated_by: 'system'
      });
    }

    for (const [name, description, stock, condition] of items) {
      const exists = await Item.findOne({ name, archived: false });
      if (!exists) {
        await Item.create({
          name, description, stock, condition,
          imageUrl: `https://placehold.co/400x300?text=${encodeURIComponent(name)}`,
          category: category._id,
          created_by: 'system',
          updated_by: 'system'
        });
      }
    }
  }

  console.log('Seed selesai: 1 admin, 4 kategori, 20 barang');
  await mongoose.disconnect();
})();
