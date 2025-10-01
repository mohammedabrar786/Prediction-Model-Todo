// Sidebar toggle
const hamburger = document.getElementById('hamburger');
const sidebar = document.getElementById('sidebar');
const threeDots = document.getElementById('threeDots');
const popupMenu = document.getElementById('popupMenu');

hamburger.addEventListener('click', () => {
  sidebar.classList.toggle('open');
  hamburger.classList.toggle('active');
});

// Popup menu toggle
threeDots.addEventListener('click', () => {
  popupMenu.classList.toggle('show');
});

// Close popup when clicking outside
document.addEventListener('click', (e) => {
  if (!threeDots.contains(e.target) && !popupMenu.contains(e.target)) {
    popupMenu.classList.remove('show');
  }
});

// Search functionality
const searchBar = document.getElementById('searchBar');
const searchSuggestions = document.getElementById('searchSuggestions');
const locations = ['Rohini, New Delhi', 'Sathyavathi College, New Delhi', 'Defence Colony, New Delhi', 'Mount Road, Chennai', 'Royapuram, Chennai'];

let selectedLocation = 'Rohini, New Delhi'; // Default

searchBar.addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase();
  const filtered = locations.filter(loc => loc.toLowerCase().includes(query));
  displaySuggestions(filtered);
});

searchBar.addEventListener('focus', () => {
  const query = searchBar.value.toLowerCase();
  const filtered = locations.filter(loc => loc.toLowerCase().includes(query));
  displaySuggestions(filtered);
});

function displaySuggestions(suggestions) {
  searchSuggestions.innerHTML = '';
  if (suggestions.length > 0) {
    suggestions.forEach(suggestion => {
      const div = document.createElement('div');
      div.textContent = suggestion;
      div.addEventListener('click', () => {
        searchBar.value = suggestion;
        selectedLocation = suggestion;
        searchSuggestions.style.display = 'none';
        updateDashboard(selectedLocation);
      });
      searchSuggestions.appendChild(div);
    });
    searchSuggestions.style.display = 'block';
  } else {
    searchSuggestions.style.display = 'none';
  }
}

// Close suggestions when clicking outside
document.addEventListener('click', (e) => {
  if (!searchBar.contains(e.target) && !searchSuggestions.contains(e.target)) {
    searchSuggestions.style.display = 'none';
  }
});

// Dashboard data
const aqiData = {
  'Rohini, New Delhi': { aqi: 120, pm25: 45, pm10: 80, forecast: 'Moderate', advice: 'Wear masks outdoors' },
  'Sathyavathi College, New Delhi': { aqi: 95, pm25: 35, pm10: 65, forecast: 'Good', advice: 'Enjoy outdoor activities' },
  'Defence Colony, New Delhi': { aqi: 150, pm25: 55, pm10: 90, forecast: 'Unhealthy', advice: 'Limit outdoor exposure' },
  'Mount Road, Chennai': { aqi: 80, pm25: 30, pm10: 50, forecast: 'Good', advice: 'Perfect for walks' },
  'Royapuram, Chennai': { aqi: 110, pm25: 40, pm10: 70, forecast: 'Moderate', advice: 'Use air purifiers' }
};

let chart;

function updateDashboard(location) {
  const data = aqiData[location];
  document.getElementById('currentAQI').textContent = `Current AQI: ${data.aqi}`;
  document.getElementById('forecast').textContent = `Forecast: ${data.forecast}`;
  document.getElementById('healthAdvice').textContent = `Health Advice: ${data.advice}`;

  // Update weather
  document.getElementById("weatherInfo").innerText = weatherData[location] || "Weather data not available";

  // Update chart
  const ctx = document.getElementById('aqiChart').getContext('2d');
  if (chart) chart.destroy();
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [{
        label: 'AQI',
        data: [data.aqi - 10, data.aqi, data.aqi + 5, data.aqi - 5, data.aqi + 10, data.aqi, data.aqi - 3],
        borderColor: '#667eea',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

// Predict button
const predictBtn = document.getElementById('predictBtn');
const siteSelect = document.getElementById('siteSelect');

predictBtn.addEventListener('click', async () => {
  const siteId = siteSelect.value;
  try {
    const response = await fetch('/predict/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `site_id=${siteId}`
    });
    const data = await response.json();
    document.getElementById('currentAQI').textContent = `Current AQI: ${data.AQI.toFixed(2)}`;
    document.getElementById('forecast').textContent = `O3: ${data.O3.toFixed(2)}, NO2: ${data.NO2.toFixed(2)}`;
    document.getElementById('healthAdvice').textContent = `Health Advice: ${data.AQI > 100 ? 'Unhealthy' : 'Good'}`;

    // Update chart with predicted AQI
    if (chart) {
      const predictedAQI = data.AQI;
      chart.data.datasets[0].data = [
        predictedAQI - 10,
        predictedAQI,
        predictedAQI + 5,
        predictedAQI - 5,
        predictedAQI + 10,
        predictedAQI,
        predictedAQI - 3,
      ];
      chart.update();
    }
  } catch (error) {
    alert('Error fetching prediction');
  }
});

// Filters
const timeFilter = document.getElementById('timeFilter');
const metricFilter = document.getElementById('metricFilter');

timeFilter.addEventListener('change', () => updateChart());
metricFilter.addEventListener('change', () => updateChart());

function updateChart() {
  const time = timeFilter.value;
  const metric = metricFilter.value;
  const data = aqiData[selectedLocation];

  let labels, chartData;
  if (time === 'hourly') {
    labels = ['1h', '2h', '3h', '4h', '5h', '6h'];
    chartData = [data[metric] - 5, data[metric], data[metric] + 3, data[metric] - 2, data[metric] + 1, data[metric]];
  } else if (time === 'daily') {
    labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    chartData = [data[metric] - 10, data[metric], data[metric] + 5, data[metric] - 5, data[metric] + 10, data[metric], data[metric] - 3];
  } else {
    labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
    chartData = [data[metric] - 15, data[metric], data[metric] + 8, data[metric] - 7];
  }

  chart.data.labels = labels;
  chart.data.datasets[0].data = chartData;
  chart.data.datasets[0].label = metric.toUpperCase();
  chart.update();
}

// Weather data
const weatherData = {
  'Rohini, New Delhi': 'Sunny, 32°C in New Delhi',
  'Sathyavathi College, New Delhi': 'Cloudy, 28°C in New Delhi',
  'Defence Colony, New Delhi': 'Rainy, 25°C in New Delhi',
  'Mount Road, Chennai': 'Sunny, 35°C in Chennai',
  'Royapuram, Chennai': 'Humid, 33°C in Chennai'
};

// Simple chatbot logic
const chatInput = document.getElementById("chatInput");
const chatLog = document.getElementById("chatLog");
const sendBtn = document.getElementById("sendBtn");

function sendMessage() {
  const userMsg = chatInput.value.trim();
  if (userMsg) {
    chatLog.innerHTML += `<div class="message user-message"><strong>You:</strong> ${userMsg}</div>`;
    chatLog.innerHTML += `<div class="message bot-message"><strong>AI:</strong> I’ll get back to you on "${userMsg}" soon!</div>`;
    chatInput.value = "";
    chatLog.scrollTop = chatLog.scrollHeight; // Auto scroll to bottom
  }
}

chatInput.addEventListener("keypress", function (e) {
  if (e.key === "Enter") {
    sendMessage();
  }
});

sendBtn.addEventListener("click", sendMessage);

const floatingChat = document.getElementById('floatingChat');
const chatPopup = document.getElementById('chatPopup');
const closeChatBtn = document.getElementById('closeChat');

floatingChat.addEventListener('click', () => {
  chatPopup.classList.add('show');
  floatingChat.style.display = 'none';
});

closeChatBtn.addEventListener('click', () => {
  chatPopup.classList.remove('show');
  floatingChat.style.display = 'flex';
});

// Toggle tip details
function toggleTip(element) {
  const p = element.querySelector('p');
  if (p.style.display === 'none' || p.style.display === '') {
    p.style.display = 'block';
  } else {
    p.style.display = 'none';
  }
}

// View product details
function viewProduct(product) {
  alert(`Learn more about ${product}`);
}

// Contact form submission
const contactForm = document.getElementById('contactForm');
contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(contactForm);
  const data = Object.fromEntries(formData);
  try {
    const response = await fetch(contactForm.dataset.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (response.ok) {
      alert('Message sent successfully!');
      contactForm.reset();
    } else {
      alert('Failed to send message.');
    }
  } catch (error) {
    alert('Error sending message.');
  }
});

// Initialize dashboard
updateDashboard(selectedLocation);

// Fade-in animation on scroll
function isInViewport(element) {
  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight && rect.bottom > 0;
}

function handleScroll() {
  const fadeIns = document.querySelectorAll('.fade-in');
  fadeIns.forEach(el => {
    if (isInViewport(el)) {
      el.classList.add('visible');
    }
  });
}

window.addEventListener('scroll', handleScroll);
window.addEventListener('load', handleScroll); // Trigger on load
