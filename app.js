let revenueChartInstance = null;
const TODAY = new Date("2026-07-04");

// 1. Generate one year of consistent, continuous data
const generateHistoricalData = () => {
  const data = [];
  let currentVal = 15000; // Starting baseline

  // Generate exactly 365 days of data backwards from today
  for (let i = 365; i >= 0; i--) {
    const date = new Date(TODAY);
    date.setDate(date.getDate() - i);

    // Random walk to make data look like a realistic stock/revenue chart
    currentVal += Math.random() * 1500 - 700;

    data.push({
      x: date.getTime(), // Timestamp for Chart.js Time Scale
      y: Math.round(currentVal),
    });
  }
  return data;
};

// Our single source of truth for the chart
const globalChartData = generateHistoricalData();

// Mock static Dashboard Data
const fetchDashboardData = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        kpis: { revenue: "$84,592.00", users: "1,245", uptime: "99.98%" },
        transactions: [
          {
            id: "TRX-001",
            date: "2026-07-01",
            client: "Acme Corp",
            amount: "$1,200",
            status: "completed",
          },
          {
            id: "TRX-002",
            date: "2026-07-02",
            client: "Globex Inc",
            amount: "$3,450",
            status: "pending",
          },
          {
            id: "TRX-003",
            date: "2026-07-03",
            client: "Initech",
            amount: "$890",
            status: "completed",
          },
          {
            id: "TRX-004",
            date: "2026-07-04",
            client: "Soylent",
            amount: "$4,200",
            status: "completed",
          },
        ],
      });
    }, 300);
  });
};

document.addEventListener("DOMContentLoaded", async () => {
  // --- UI LOGIC (Menus & Navigation) ---
  const menuToggle = document.getElementById("menu-toggle");
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  const toggleMenu = () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("active");
  };

  if (menuToggle) menuToggle.addEventListener("click", toggleMenu);
  if (overlay) overlay.addEventListener("click", toggleMenu);

  const navLinks = document.querySelectorAll(".nav-links a");
  const viewSections = document.querySelectorAll(".view-section");

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      document
        .querySelectorAll(".nav-links li")
        .forEach((li) => li.classList.remove("active"));
      e.currentTarget.parentElement.classList.add("active");

      const targetId = e.currentTarget.getAttribute("data-target");
      viewSections.forEach((view) => view.classList.remove("active"));
      document.getElementById(targetId).classList.add("active");

      if (window.innerWidth < 1024) toggleMenu();
    });
  });

  // --- DASHBOARD INIT ---
  try {
    const dashboardData = await fetchDashboardData();

    document.getElementById("kpi-revenue").innerText =
      dashboardData.kpis.revenue;
    document.getElementById("kpi-users").innerText = dashboardData.kpis.users;
    document.getElementById("kpi-uptime").innerText = dashboardData.kpis.uptime;

    const tbody = document.getElementById("table-body");
    dashboardData.transactions.forEach((trx) => {
      const row = document.createElement("tr");
      row.innerHTML = `
                <td>${trx.id}</td>
                <td>${trx.date}</td>
                <td>${trx.client}</td>
                <td>${trx.amount}</td>
                <td><span class="status ${trx.status}">${trx.status.charAt(0).toUpperCase() + trx.status.slice(1)}</span></td>
            `;
      tbody.appendChild(row);
    });

    // Initialize Chart with Time Scale and Zoom Plugin
    const ctx = document.getElementById("revenueChart").getContext("2d");

    // Default View: Last 30 Days
    const defaultStart = new Date(TODAY);
    defaultStart.setMonth(defaultStart.getMonth() - 1);

    revenueChartInstance = new Chart(ctx, {
      type: "line",
      data: {
        datasets: [
          {
            label: "Revenue ($)",
            data: globalChartData,
            borderColor: "#4361ee",
            backgroundColor: "rgba(67, 97, 238, 0.1)",
            borderWidth: 2,
            fill: true,
            tension: 0.2, // slight curve
            pointRadius: 0, // hide dots for cleaner look
            pointHitRadius: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          zoom: {
            pan: {
              enabled: true,
              mode: "x", // Allow dragging horizontally
            },
            zoom: {
              wheel: { enabled: true },
              pinch: { enabled: true },
              mode: "x",
            },
          },
        },
        scales: {
          x: {
            type: "time", // Native Time parsing
            time: {
              unit: "day",
              displayFormats: { day: "MMM d" },
            },
            min: defaultStart.getTime(), // Snap view to 1 Month ago
            max: TODAY.getTime(), // Snap view to Today
          },
          y: { beginAtZero: false }, // Auto-scales Y based on data in view
        },
        interaction: { intersect: false, mode: "index" },
      },
    });

    // Chart Interactive Filters - Updating the Viewport, NOT the data!
    const filterBtns = document.querySelectorAll(".filter-btn");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        // Update active button styles
        filterBtns.forEach((b) => b.classList.remove("active"));
        e.target.classList.add("active");

        // Calculate new start date
        const monthsBack = parseInt(e.target.getAttribute("data-months"));
        const newStart = new Date(TODAY);
        newStart.setMonth(newStart.getMonth() - monthsBack);

        // Update chart viewport boundaries
        revenueChartInstance.options.scales.x.min = newStart.getTime();
        revenueChartInstance.options.scales.x.max = TODAY.getTime();

        // Triggers native smooth animation
        revenueChartInstance.update();
      });
    });
  } catch (error) {
    console.error("Failed to load dashboard data:", error);
  }
});
