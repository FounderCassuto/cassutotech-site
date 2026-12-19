// Pure request rules: shared by the page and the offline tests.
const Requests = (() => {
  const routes = [
    {
      "id": "windows",
      "code": "PC-01",
      "label": "Windows PC or laptop",
      "description": "Setup, slow performance, software, updates, and everyday Windows problems.",
      "problems": [
        "It is running slowly",
        "It will not start correctly",
        "A program or account is not working",
        "I need help setting it up"
      ]
    },
    {
      "id": "network",
      "code": "NET-02",
      "label": "Printer or Wi-Fi",
      "description": "Printer setup, connection problems, and help with home Wi-Fi.",
      "problems": [
        "The printer will not print",
        "Wi-Fi is slow or disconnecting",
        "A device will not connect",
        "I need help with a new setup"
      ]
    },
    {
      "id": "gaming",
      "code": "GAME-03",
      "label": "Gaming PC or console",
      "description": "Setup, performance problems, connections, controllers, and accessories.",
      "problems": [
        "Games are slow or crashing",
        "The system will not start",
        "A controller or accessory is not working",
        "I need setup or upgrade advice"
      ]
    },
    {
      "id": "smart-home",
      "code": "HOME-04",
      "label": "Smart-home device",
      "description": "Setup and basic troubleshooting for smart home devices and their apps.",
      "problems": [
        "The device will not connect",
        "The app or account is not working",
        "I need help with a new device",
        "My devices stopped responding"
      ]
    }
  ];
  const conditions = [
    "It still works, but the problem is annoying",
    "It is barely usable",
    "It is not working at all",
    "I am not sure"
  ];

  function tomorrow(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric'
    }).formatToParts(now);
    const part = name => Number(parts.find(p => p.type === name).value);
    return new Date(Date.UTC(part('year'), part('month') - 1, part('day') + 1))
      .toISOString().slice(0, 10);
  }

  function validDate(day, minimum) {
    const date = new Date(day + 'T12:00:00Z');
    return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= minimum &&
      !isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === day;
  }

  function dateLabel(day) {
    return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', {
      timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  function recipientError(delivery, value) {
    if (delivery === 'email') {
      const parts = value.split('@');
      if (parts.length !== 2 || !parts[0] || parts[0].length > 64 ||
          !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(parts[0]) ||
          /(^\.|\.\.|\.$)/.test(parts[0]) ||
          !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(parts[1])) {
        return 'Enter an email address like name@example.com.';
      }
    } else if (delivery === 'text') {
      if (!/^(?:\+?1[. -]?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[. -]?[2-9]\d{2}[. -]?\d{4}$/.test(value)) {
        return 'Enter a US phone number with area code, like (618) 555-0123.';
      }
    } else return 'Choose how to receive the agreement.';
    return '';
  }

  function errors(data, minimum = tomorrow()) {
    const result = {};
    if (!validDate(data.preferred, minimum)) result.preferred = 'Choose tomorrow or later (Central time).';
    if (data.backup) {
      if (!validDate(data.backup, minimum)) result.backup = 'Choose tomorrow or later, or leave blank.';
      else if (data.backup === data.preferred) result.backup = 'Choose a different day or leave blank.';
    }
    const error = recipientError(data.delivery, data.recipient);
    if (error) result.recipient = error;
    return result;
  }

  function booking(d, path) {
    return [
      'CassutoTech service request',
      path === 'company' ? 'Company: ' + d.organization + ' · Role: ' + d.role : 'Personal or home',
      'Name: ' + d.client, 'Location: ' + d.town,
      'Device: ' + d.device, 'Issue: ' + d.issue, 'Support: ' + d.mode,
      'Preferred: ' + dateLabel(d.preferred),
      d.backup && 'Backup: ' + dateLabel(d.backup),
      'Time (Central): ' + d.period,
      'Square agreement by ' + d.delivery + ': ' + d.recipient,
      'Please confirm availability.'
    ].filter(Boolean).join('\n');
  }

  function sms(number, message, platform) {
    const ios = /iPhone|iPad|iPod/i.test(platform.userAgent) ||
      (platform.platform === 'MacIntel' && platform.maxTouchPoints > 1);
    return 'sms:' + number + (ios ? '&' : '?') + 'body=' + encodeURIComponent(message);
  }

  return { routes, conditions, tomorrow, recipientError, errors, booking, sms };
})();
if (typeof module !== 'undefined') module.exports = Requests;
