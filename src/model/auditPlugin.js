// Menambahkan 5 field wajib ke setiap schema:
// created_by, updated_by, created_at, updated_at, archived
module.exports = function auditPlugin(schema) {
  schema.add({
    created_by: { type: String, default: 'system' },
    updated_by: { type: String, default: 'system' },
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now },
    archived: { type: Boolean, default: false }
  });

  schema.pre('save', async function () {
    if (!this.isNew) this.updated_at = new Date();
  });

  schema.pre(['findOneAndUpdate', 'updateOne', 'updateMany'], async function () {
    this.set({ updated_at: new Date() });
  });
};
