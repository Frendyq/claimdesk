import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

export default function LandingForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', phone: '', description: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!form.full_name.trim() || !form.phone.trim() || !form.description.trim()) {
      setError('Пожалуйста, заполните все поля');
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (files.length > 0) {
        await api.postPublicMultipart('/applications', form, files);
      } else {
        await api.postPublic('/applications', form);
      }
      navigate('/success');
    } catch (e: any) {
      setError(e?.message ? `Ошибка отправки: ${e.message}` : 'Ошибка отправки. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;

    setFiles((prev) => [...prev, ...selected]);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const formatSize = (size: number) => {
    if (size < 1024) return `${size} Б`;
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} КБ`;
    return `${(size / (1024 * 1024)).toFixed(1)} МБ`;
  };

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box' as const,
    padding: '10px 12px',
    border: '1px solid #d1d5db',
    borderRadius: 8,
    fontSize: 14,
    color: '#1e293b',
    outline: 'none',
    backgroundColor: '#fff',
    transition: 'border-color 0.15s',
    fontFamily: 'inherit',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f0f2f5', fontFamily: "'Inter', system-ui, sans-serif", display: 'flex', flexDirection: 'column' }}>
      <header style={{ backgroundColor: '#fff', borderBottom: '1px solid #e8eaed', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚖️</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>Юридическая</div>
            <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.2 }}>информационная система</div>
          </div>
        </div>
        <button
          onClick={() => { window.location.href = '/dashboard'; }}
          style={{ fontSize: 13, color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
        >
          Войти в систему →
        </button>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
        <div style={{ width: '100%', maxWidth: 900, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'center' }}>
          <div>
            <h1 style={{ fontSize: 36, fontWeight: 800, color: '#0f172a', lineHeight: 1.25, margin: '0 0 16px' }}>
              Защитим ваши права
              <br />
              <span style={{ color: '#2563eb' }}>по страховым спорам</span>
            </h1>
            <p style={{ fontSize: 15, color: '#64748b', lineHeight: 1.7, margin: '0 0 32px' }}>
              Профессиональная юридическая помощь при ДТП и страховых выплатах.
              Оставьте заявку — специалист свяжется в течение часа.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {[
                { n: '500+', t: 'Выигранных дел' },
                { n: '98%', t: 'Успешных исходов' },
                { n: '5 лет', t: 'Опыта работы' },
              ].map((item) => (
                <div key={item.t} style={{ backgroundColor: '#fff', border: '1px solid #e8eaed', borderRadius: 12, padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb' }}>{item.n}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{item.t}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ backgroundColor: '#fff', borderRadius: 16, border: '1px solid #e8eaed', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', padding: 32 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1e293b', margin: '0 0 6px' }}>Оставить заявку</h2>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 24px' }}>Мы обработаем заявку в кратчайшие сроки</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>ФИО</label>
                <input style={inputStyle} type="text" placeholder="Иванов Иван Иванович" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Телефон</label>
                <input style={inputStyle} type="tel" placeholder="+7 (700) 000-00-00" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Описание ситуации</label>
                <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 100 }} placeholder="Кратко опишите произошедшее..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Файлы к заявлению</label>
                <label style={{ display: 'block', border: '1px dashed #cbd5e1', borderRadius: 12, padding: '14px 16px', cursor: loading ? 'default' : 'pointer', backgroundColor: '#f8fafc', color: '#475569', fontSize: 13, fontWeight: 600 }}>
                  Прикрепить документы, фото или PDF
                  <input type="file" multiple style={{ display: 'none' }} onChange={handleFilesChange} disabled={loading} />
                </label>

                {files.length > 0 && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {files.map((file, index) => (
                      <div key={`${file.name}-${file.size}-${index}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 10, backgroundColor: '#fff' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.name}</div>
                          <div style={{ fontSize: 12, color: '#94a3b8' }}>{formatSize(file.size)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          disabled={loading}
                          style={{ border: 'none', background: 'none', color: '#ef4444', cursor: loading ? 'default' : 'pointer', fontWeight: 700 }}
                        >
                          Удалить
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 14px' }}>
                  <span style={{ fontSize: 13, color: '#dc2626' }}>⚠ {error}</span>
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: 8,
                  backgroundColor: loading ? '#93c5fd' : '#2563eb',
                  color: '#fff',
                  border: 'none',
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: loading ? 'default' : 'pointer',
                  transition: 'background 0.15s',
                  fontFamily: 'inherit',
                }}
              >
                {loading ? 'Отправка...' : 'Отправить заявку'}
              </button>
            </div>

            <p style={{ fontSize: 11, color: '#cbd5e1', textAlign: 'center', marginTop: 16 }}>
              Нажимая кнопку, вы соглашаетесь на обработку персональных данных
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
