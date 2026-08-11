// Định dạng "YYYY-MM-DD HH:mm:ss" dùng cho các field ngày trong database
const toSqlDateTime = (date = new Date()) =>
    date.toISOString().replace('T', ' ').substring(0, 19);

// "YYYY-MM-DD" => "DD/MM/YYYY" (giữ nguyên nếu không đúng dạng)
const toDisplayDate = (isoDate) => {
    if (typeof isoDate !== 'string') return isoDate;
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// "YYYY-MM-DD HH:mm:ss" => "DD/MM/YYYY HH:mm"
const toDisplayDateTime = (sqlDateTime) => {
    if (typeof sqlDateTime !== 'string' || !sqlDateTime.includes(' ')) return sqlDateTime || '';
    const [datePart, timePart] = sqlDateTime.split(' ');
    const displayDate = toDisplayDate(datePart);
    if (displayDate === datePart && datePart.split('-').length !== 3) return sqlDateTime;
    return `${displayDate} ${timePart.substring(0, 5)}`;
};

// "HH:mm" => "HH:mm" cộng thêm số giờ (mặc định 1 giờ)
const addHoursToTime = (time, hours = 1) => {
    const [rawHour, rawMinute] = (time || '').split(':');
    const hour = parseInt(rawHour, 10) + hours;
    return `${hour < 10 ? `0${hour}` : `${hour}`}:${rawMinute || '00'}`;
};

module.exports = {
    toSqlDateTime,
    toDisplayDate,
    toDisplayDateTime,
    addHoursToTime
};
