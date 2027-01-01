
// =====================================
// MOBILE NAVIGATION
// =====================================

const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", function () {
    navigation.classList.toggle("show");

    const isOpen = navigation.classList.contains("show");

    menuToggle.textContent = isOpen ? "✕" : "☰";
    menuToggle.setAttribute("aria-expanded", isOpen);
  });

  navigation.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      navigation.classList.remove("show");
      menuToggle.textContent = "☰";
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}


// =====================================
// AUTOMATIC COPYRIGHT YEAR
// =====================================

const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


// =====================================
// ACCOUNT TYPE SELECTION
// =====================================

const accountTabs = document.querySelectorAll(".account-tab");
const accountType = document.getElementById("accountType");
const agentFields = document.getElementById("agentFields");
const agentAddress = document.getElementById("agentAddress");

accountTabs.forEach(function (tab) {
  tab.addEventListener("click", function () {

    accountTabs.forEach(function (item) {
      item.classList.remove("active");
    });

    tab.classList.add("active");

    const selectedRole = tab.dataset.role;

    if (accountType) {
      accountType.value = selectedRole;
    }

    if (selectedRole === "agent") {
      if (agentFields) agentFields.hidden = false;
      if (agentAddress) agentAddress.required = true;
    } else {
      if (agentFields) agentFields.hidden = true;

      if (agentAddress) {
        agentAddress.required = false;
        agentAddress.value = "";
      }
    }

    const submitButton = document.querySelector(".register-submit");

    if (submitButton) {
      submitButton.textContent =
        selectedRole === "agent"
          ? "Submit Agent Application"
          : "Create Account";
    }

    const registerMessage = document.getElementById("registerMessage");

    if (registerMessage) {
      registerMessage.textContent = "";
    }
  });
});


// =====================================
// SUPABASE DATABASE CONNECTION
// =====================================

const SUPABASE_URL =
  "https://dikywnfzzowrxvumnkco.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_nGzZ_2yRwY2KZEtkFKlv5g_DbT55o79";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    global: {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY
      }
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);

// =====================================
// CUSTOMER AND AGENT REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

  registerForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const message = document.getElementById("registerMessage");

    const fullName =
      document.getElementById("fullName").value.trim();

    const phone =
      document.getElementById("regPhone").value.trim();

    const email =
      document.getElementById("regEmail").value.trim().toLowerCase();

    const password =
      document.getElementById("regPassword").value;

    const confirmPassword =
      document.getElementById("confirmPassword").value;

    const selectedRole = accountType.value;

    const businessName =
      document.getElementById("businessName")?.value.trim() || "";

    const businessAddress =
      document.getElementById("agentAddress")?.value.trim() || "";

    message.style.color = "#DC2626";

    if (!fullName || !/^[0-9]{11}$/.test(phone) || !email) {
      message.textContent =
        "Please enter your full name, valid 11-digit phone number and email.";
      return;
    }

    if (password.length < 8) {
      message.textContent =
        "Password must contain at least 8 characters.";
      return;
    }

    if (password !== confirmPassword) {
      message.textContent = "Passwords do not match.";
      return;
    }

    if (selectedRole === "agent" && !businessAddress) {
      message.textContent = "Please enter your contact address.";
      return;
    }

    const submitButton =
      registerForm.querySelector(".register-submit");

    submitButton.disabled = true;
    submitButton.textContent = "Creating Account...";

    try {

      const { data, error } =
        await supabaseClient.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              full_name: fullName,
              phone: phone,
              account_type: selectedRole
            }
          }
        });

      if (error) throw error;

      if (!data.user || !data.session) {
        throw new Error(
          "Account confirmation is still required. Please check Supabase Email settings."
        );
      }

      if (selectedRole === "agent") {

        const { error: applicationError } =
          await supabaseClient
            .from("agent_applications")
            .insert({
              user_id: data.user.id,
              business_name: businessName || null,
              business_address: businessAddress,
              status: "pending"
            });

        if (applicationError) {
          console.error("Agent application error:", applicationError);

          message.style.color = "#DC2626";
          message.textContent =
            "Account created, but Agent Application could not be submitted. Please contact support.";

          return;
        }

        message.style.color = "#087B5B";
        message.textContent =
          "Account created successfully! Your Agent Application is awaiting Admin approval.";

      } else {

        message.style.color = "#087B5B";
        message.textContent =
          "Congratulations! Your Customer Account has been created successfully.";
      }

      registerForm.reset();

      if (accountType.value === "agent") {
        document.querySelector('[data-role="customer"]')?.click();
      }

    } catch (error) {

      console.error("Registration error:", error);

      message.style.color = "#DC2626";

      const errorText = (error.message || "").toLowerCase();

      if (
        errorText.includes("already") ||
        errorText.includes("registered") ||
        errorText.includes("duplicate")
      ) {
        message.textContent =
          "This email or phone number may already be registered. Please try logging in.";
      }

      else if (
        errorText.includes("fetch") ||
        errorText.includes("network") ||
        errorText.includes("edge function") ||
        errorText.includes("request")
      ) {
        message.textContent =
          "Unable to connect right now. Please check your internet connection and try again.";
      }

      else if (
        errorText.includes("password") ||
        errorText.includes("weak")
      ) {
        message.textContent =
          "Please choose a stronger password with at least 8 characters.";
      }

      else {
        message.textContent =
          "Sorry, we couldn't create your account right now. Please try again later or contact support.";
      }

    } finally {

      submitButton.disabled = false;
      submitButton.textContent = "Create Account";

    }

  });

}


// =====================================
// REAL LOGIN WITH ROLE-BASED DASHBOARDS
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

  loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const phone =
      document.getElementById("loginPhone").value.trim();

    const password =
      document.getElementById("loginPassword").value;

    const message =
      document.getElementById("loginMessage");

    const button =
      document.getElementById("loginButton");

    message.style.color = "#DC2626";

    if (!/^[0-9]{11}$/.test(phone)) {
      message.textContent =
        "Please enter a valid 11-digit phone number.";
      return;
    }

    if (!password) {
      message.textContent = "Please enter your password.";
      return;
    }

    button.disabled = true;
    button.textContent = "Logging in...";
    message.textContent = "";

    try {

      const { data, error } =
        await supabaseClient.functions.invoke("phone-login", {
          body: { phone, password }
        });

      if (error) {

        let serverMessage = "";

        try {
          const responseData = error.context
            ? await error.context.json()
            : null;

          serverMessage = responseData?.error || "";

        } catch (e) {
          console.log("Could not read server error:", e);
        }

        throw new Error(
          serverMessage || error.message || "Login failed."
        );
      }

      if (!data || !data.session) {
        throw new Error(
          data?.error || "Unable to login. Please try again."
        );
      }

      const { error: sessionError } =
        await supabaseClient.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        });

      if (sessionError) throw sessionError;

      const dashboardLoaded = await loadUserDashboard(data.session.user);

if (!dashboardLoaded) {
  return;
}
      
// HIDE PUBLIC HOMEPAGE AFTER SUCCESSFUL LOGIN
document.body.classList.add("logged-in");

window.scrollTo({
  top: 0,
  behavior: "smooth"
});
      
      message.style.color = "#087B5B";
      message.textContent = "Login successful! Welcome back.";

      loginForm.reset();

      console.log("AL-ILYAS login successful.");

   } catch (error) {

  console.error("Login error:", error);

  message.style.color = "#DC2626";

  const errorText = (error.message || "").toLowerCase();

  if (
    errorText.includes("invalid") ||
    errorText.includes("password") ||
    errorText.includes("credentials")
  ) {
    message.textContent =
      "Your phone number or password is incorrect. Please check and try again.";
  }

  else if (
    errorText.includes("fetch") ||
    errorText.includes("network") ||
    errorText.includes("edge function") ||
    errorText.includes("request")
  ) {
    message.textContent =
      "Unable to connect right now. Please check your internet connection and try again.";
  }

  else {
    message.textContent =
      "Sorry, we couldn't complete your login. Please try again later or contact support.";
  }

} finally {
      button.disabled = false;
      button.textContent = "Login to Account";
    }

  });

}


// =====================================
// HIDE ALL DASHBOARDS
// =====================================

function hideAllDashboards() {

  const dashboardIds = [
    "customerDashboard",
    "agentDashboard",
    "adminDashboard"
  ];

  dashboardIds.forEach(function (id) {

    const element = document.getElementById(id);

    if (element) {
      element.style.display = "none";
    }

  });

}


// =====================================
// MAIN DASHBOARD ROUTER
// =====================================

async function loadUserDashboard(user) {

  hideAllDashboards();

  try {

    const { data: profile, error } =
      await supabaseClient
        .from("profiles")
        .select("full_name, role, account_status")
        .eq("id", user.id)
        .maybeSingle();

    if (error) throw error;

    if (!profile) {
      throw new Error("Account profile not found.");
    }

    if (profile.account_status !== "active") {
      throw new Error(
        "Your account is not active or is awaiting approval."
      );
    }

    if (profile.role === "customer") {
      return await loadCustomerDashboard(user);
    }

    if (profile.role === "agent") {
      return await loadAgentDashboard(user, profile);
    }

    if (profile.role === "admin") {
      return await loadAdminDashboard(profile);
    }

    throw new Error("Unauthorized account role.");

  } catch (error) {

    console.error("Dashboard routing error:", error);

    hideAllDashboards();

    const loginSection =
      document.getElementById("login");

    const loginMessage =
      document.getElementById("loginMessage");

    if (loginSection) {
      loginSection.style.display = "block";
    }

    if (loginMessage) {
      loginMessage.style.color = "#DC2626";
      loginMessage.textContent = error.message;
    }

    return false;
  }

}

// =====================================
// LOAD CUSTOMER DASHBOARD
// =====================================

async function loadCustomerDashboard(user) {

  const dashboard =
    document.getElementById("customerDashboard");

  const loginSection =
    document.getElementById("login");

  const dashboardMessage =
    document.getElementById("dashboardMessage");

  try {

    const [profileResult, walletResult] =
      await Promise.all([

        supabaseClient
          .from("profiles")
          .select("full_name, role, account_status")
          .eq("id", user.id)
          .maybeSingle(),

        supabaseClient
          .from("wallets")
          .select("balance")
          .eq("user_id", user.id)
          .maybeSingle()

      ]);

    if (profileResult.error) throw profileResult.error;
    if (walletResult.error) throw walletResult.error;

    const profile = profileResult.data;
    const wallet = walletResult.data;

    if (!profile || profile.role !== "customer") {
      throw new Error("Invalid customer account.");
    }

    if (profile.account_status !== "active") {
      throw new Error("Your account is not active.");
    }

    document.getElementById("customerName").textContent =
      profile.full_name || "Customer";

    const balance = Number(wallet?.balance ?? 0);

    document.getElementById("customerWalletBalance").textContent =
      new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 2
      }).format(balance);

    document.getElementById("customerAccountStatus").textContent =
      "● Active Customer";

    dashboard.style.display = "block";

    if (loginSection) {
      loginSection.style.display = "none";
    }

    if (dashboardMessage) {
      dashboardMessage.textContent = "";
    }

  // Load customer's own transaction history
await loadCustomerTransactionHistory(user.id);

// Load customer's Transaction PIN status
await loadTransactionPinStatus("customer");
    
    console.log("Customer dashboard loaded.");

    return true;

  } catch (error) {

    console.error("Customer dashboard error:", error);

    throw error;
  }

}


// =====================================
// LOAD AGENT DASHBOARD
// REAL SUPABASE DATA
// =====================================

async function loadAgentDashboard(user, profile) {

  const dashboard = document.getElementById("agentDashboard");
  const loginSection = document.getElementById("login");

  if (!dashboard || !user) {
    throw new Error("Agent dashboard or user not found.");
  }

  const formatMoney = (value) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2
    }).format(Number(value || 0));
  };

  // =====================================
  // LOAD WALLET BALANCE
  // =====================================

  const { data: wallet, error: walletError } =
    await supabaseClient
      .from("wallets")
      .select("balance")
      .eq("user_id", user.id)
      .maybeSingle();

  if (walletError) throw walletError;

  // =====================================
  // LOAD ALL AGENT TRANSACTION STATS
  // =====================================

  const { data: transactions, error: transactionError } =
    await supabaseClient
      .from("service_transactions")
      .select("status, agent_margin")
      .eq("user_id", user.id);

  if (transactionError) throw transactionError;

  const allTransactions = transactions || [];

  const successfulTransactions = allTransactions.filter(
    transaction =>
      String(transaction.status).toLowerCase() === "successful"
  );

  const totalProfit = successfulTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.agent_margin || 0),
    0
  );

  // =====================================
  // UPDATE WELCOME NAME
  // =====================================

  const welcomeHeading =
    dashboard.querySelector(".agent-welcome h2");

  if (welcomeHeading) {
    welcomeHeading.textContent =
      "Welcome, " + (profile.full_name || "Agent") + "!";
  }

  // =====================================
  // UPDATE WALLET BALANCE
  // =====================================

  const walletHeading =
    dashboard.querySelector(".agent-wallet h2");

  if (walletHeading) {
    walletHeading.textContent =
      formatMoney(wallet?.balance);
  }

  // =====================================
  // UPDATE TOTAL PROFIT
  // =====================================

  const profitElement =
    document.getElementById("agentTotalProfit");

  if (profitElement) {
    profitElement.textContent = formatMoney(totalProfit);
  }

  // =====================================
  // UPDATE TOTAL TRANSACTIONS
  // =====================================

  const transactionCountElement =
    document.getElementById("agentTotalTransactions");

  if (transactionCountElement) {
    transactionCountElement.textContent =
      allTransactions.length.toLocaleString("en-NG");
  }

  // =====================================
  // UPDATE ACCOUNT STATUS
  // =====================================

  const statusElement =
    document.getElementById("agentAccountStatus");

  if (statusElement) {
    statusElement.textContent =
      profile.account_status || "Unknown";
  }

  // =====================================
  // LOAD RECENT TRANSACTIONS
  // =====================================

  const recentContainer =
    document.getElementById("agentRecentTransactions");

  if (recentContainer) {

    const { data: recentTransactions, error: recentError } =
      await supabaseClient
        .from("service_transactions")
        .select("service_type, amount, status, customer_phone, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5);

    if (recentError) throw recentError;

    recentContainer.innerHTML = "";

    if (!recentTransactions || recentTransactions.length === 0) {

      const empty = document.createElement("div");
      empty.className = "agent-empty";

      const title = document.createElement("strong");
      title.textContent = "No transactions yet";

      const description = document.createElement("p");
      description.textContent =
        "Your recent transactions will appear here.";

      empty.append(title, description);
      recentContainer.appendChild(empty);

    } else {

      recentTransactions.forEach(transaction => {

        const item = document.createElement("div");
        item.className = "agent-transaction-item";

        const details = document.createElement("div");

        const service = document.createElement("strong");
        service.textContent =
          String(transaction.service_type || "Service")
            .replaceAll("_", " ")
            .toUpperCase();

        const phone = document.createElement("p");
        phone.textContent =
          transaction.customer_phone || "No phone number";

        const date = document.createElement("small");
        date.textContent = transaction.created_at
          ? new Date(transaction.created_at).toLocaleString("en-NG")
          : "";

        details.append(service, phone, date);

        const payment = document.createElement("div");

        const amount = document.createElement("strong");
        amount.textContent = formatMoney(transaction.amount);

        const status = document.createElement("small");
        status.textContent = transaction.status || "Unknown";

        payment.append(amount, status);

        item.append(details, payment);
        recentContainer.appendChild(item);

      });

    }
  }

  // =====================================
// SHOW AGENT DASHBOARD
// =====================================

dashboard.style.display = "block";

if (loginSection) {
  loginSection.style.display = "none";
}

// Load agent's Transaction PIN status
await loadTransactionPinStatus("agent");

  console.log("Agent dashboard loaded with real Supabase data.");

  return true;
}

// =====================================
// LOAD ADMIN BUSINESS OVERVIEW
// =====================================

async function loadAdminBusinessOverview() {

  const formatNaira = function (amount) {
    return "₦" + Number(amount || 0).toLocaleString(
      "en-NG",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    );
  };

  try {

    // LOAD CUSTOMER AND AGENT COUNTS
    const [customersResult, agentsResult] =
      await Promise.all([

        supabaseClient
          .from("profiles")
          .select("id", {
            count: "exact",
            head: true
          })
          .eq("role", "customer"),

        supabaseClient
          .from("profiles")
          .select("id", {
            count: "exact",
            head: true
          })
          .eq("role", "agent")

      ]);

    if (customersResult.error) {
      throw customersResult.error;
    }

    if (agentsResult.error) {
      throw agentsResult.error;
    }

    // LOAD ALL SERVICE TRANSACTIONS IN BATCHES
    let allTransactions = [];
    let start = 0;
    const batchSize = 1000;

    while (true) {

      const { data, error } =
        await supabaseClient
          .from("service_transactions")
          .select("status, amount, actual_charge, company_gross_margin, service_type, customer_phone, created_at")
          .order("created_at", { ascending: false })
          .range(start, start + batchSize - 1);

      if (error) throw error;

      if (!data || data.length === 0) {
        break;
      }

      allTransactions = allTransactions.concat(data);

      if (data.length < batchSize) {
        break;
      }

      start += batchSize;
    }

   
    // =====================================
    // CALCULATE BUSINESS FIGURES
    // =====================================

    let revenue = 0;
    let profit = 0;

    let dataRevenue = 0;
    let dataProfit = 0;

    let airtimeRevenue = 0;
    let airtimeProfit = 0;

    let successful = 0;
    let pending = 0;
    let failed = 0;

   // TODAY'S BUSINESS FIGURES

let todayRevenue = 0;
let todayProfit = 0;
let todayTransactions = 0;
    
    // TODAY & MONTHLY BUSINESS FIGURES

const now = new Date();

// TODAY

const todayStart = new Date(
  now.getFullYear(),
  now.getMonth(),
  now.getDate()
);

const tomorrowStart = new Date(
  now.getFullYear(),
  now.getMonth(),
  now.getDate() + 1
);

// THIS MONTH

const monthStart = new Date(
  now.getFullYear(),
  now.getMonth(),
  1
);

const nextMonthStart = new Date(
  now.getFullYear(),
  now.getMonth() + 1,
  1
);

// MONTHLY TOTALS

let monthlyRevenue = 0;
let monthlyProfit = 0;
let monthlyTransactions = 0;
    allTransactions.forEach(function (transaction) {

      const status = String(
        transaction.status || ""
      ).toLowerCase();

      const service = String(
        transaction.service_type || ""
      ).toLowerCase();

      if (status === "successful") {

        successful++;

        const charge = Number(
          transaction.actual_charge ??
          transaction.amount ??
          0
        );

        const margin = Number(
          transaction.company_gross_margin || 0
        );

        revenue += charge;
        profit += margin;
        
// CHECK TODAY'S SUCCESSFUL TRANSACTIONS

const transactionDate = new Date(
  transaction.created_at
);

if (
  transaction.created_at &&
  transactionDate >= todayStart &&
  transactionDate < tomorrowStart
) {
  todayRevenue += charge;
  todayProfit += margin;
  todayTransactions++;
}
        // CHECK THIS MONTH'S SUCCESSFUL TRANSACTIONS

if (
  transaction.created_at &&
  transactionDate >= monthStart &&
  transactionDate < nextMonthStart
) {
  monthlyRevenue += charge;
  monthlyProfit += margin;
  monthlyTransactions++;
}
        
        if (service === "data") {
          dataRevenue += charge;
          dataProfit += margin;
        }

        else if (service === "airtime") {
          airtimeRevenue += charge;
          airtimeProfit += margin;
        }

      }

      else if (status === "pending") {
        pending++;
      }

      else if (status === "failed") {
        failed++;
      }

    });


    // =====================================
    // UPDATE BUSINESS OVERVIEW
    // =====================================

    document.getElementById("adminTotalRevenue").textContent =
      formatNaira(revenue);

    document.getElementById("adminBusinessProfit").textContent =
      formatNaira(profit);

    document.getElementById("adminTotalCustomers").textContent =
      Number(customersResult.count || 0).toLocaleString();

    document.getElementById("adminTotalAgents").textContent =
      Number(agentsResult.count || 0).toLocaleString();

    
// UPDATE TODAY'S BUSINESS REPORT

document.getElementById("adminTodayRevenue").textContent =
  formatNaira(todayRevenue);

document.getElementById("adminTodayProfit").textContent =
  formatNaira(todayProfit);

document.getElementById("adminTodayTransactions").textContent =
  todayTransactions.toLocaleString();

    // UPDATE MONTHLY BUSINESS REPORT

document.getElementById("adminMonthlyRevenue").textContent =
  formatNaira(monthlyRevenue);

document.getElementById("adminMonthlyProfit").textContent =
  formatNaira(monthlyProfit);

document.getElementById("adminMonthlyTransactions").textContent =
  monthlyTransactions.toLocaleString();

    // DATA REPORT

    document.getElementById("adminDataRevenue").textContent =
      formatNaira(dataRevenue);

    document.getElementById("adminDataProfit").textContent =
      formatNaira(dataProfit);


    // AIRTIME REPORT

    document.getElementById("adminAirtimeRevenue").textContent =
      formatNaira(airtimeRevenue);

    document.getElementById("adminAirtimeProfit").textContent =
      formatNaira(airtimeProfit);


    // TRANSACTION SUMMARY

    document.getElementById("adminSuccessfulTransactions").textContent =
      successful.toLocaleString();

    document.getElementById("adminPendingTransactions").textContent =
      pending.toLocaleString();

    document.getElementById("adminFailedTransactions").textContent =
      failed.toLocaleString();


    
// =====================================
// UPDATE ADMIN RECENT TRANSACTIONS
// =====================================

const recentBody =
  document.getElementById("recentTransactionsBody");

if (recentBody) {

  recentBody.innerHTML = "";

  const recentTransactions = allTransactions.slice(0, 10);

  if (recentTransactions.length === 0) {

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 4;
    cell.className = "admin-empty";
    cell.textContent = "No transactions available yet.";

    row.appendChild(cell);
    recentBody.appendChild(row);

  } else {

    recentTransactions.forEach(function (transaction) {

      const row = document.createElement("tr");

      const serviceCell = document.createElement("td");
      const amountCell = document.createElement("td");
      const statusCell = document.createElement("td");
      const dateCell = document.createElement("td");

      serviceCell.textContent =
        (transaction.service_type || "Service") +
        (transaction.customer_phone
          ? " - " + transaction.customer_phone
          : "");

      amountCell.textContent =
        formatNaira(
          transaction.actual_charge ??
          transaction.amount ??
          0
        );

      statusCell.textContent =
        transaction.status || "Unknown";

      statusCell.style.fontWeight = "700";

      const status = String(
        transaction.status || ""
      ).toLowerCase();

      if (status === "successful") {
        statusCell.style.color = "#087B5B";
      } else if (status === "pending") {
        statusCell.style.color = "#D97706";
      } else if (status === "failed") {
        statusCell.style.color = "#DC2626";
      }

      dateCell.textContent =
        transaction.created_at
          ? new Date(transaction.created_at).toLocaleString()
          : "-";

      row.append(
        serviceCell,
        amountCell,
        statusCell,
        dateCell
      );

      recentBody.appendChild(row);

    });

  }

}
    
    console.log("Admin business overview loaded successfully.");

  } catch (error) {

    console.error("Admin business overview error:", error);

    const message =
      document.getElementById("adminDashboardMessage");

    if (message) {
      message.textContent =
        "Could not load business overview: " + error.message;
    }

  }

}

// =====================================
// LOAD SUPER ADMIN DASHBOARD
// =====================================

async function loadAdminDashboard(profile) {

  const dashboard =
    document.getElementById("adminDashboard");

  const loginSection =
    document.getElementById("login");

  if (!dashboard) {
    throw new Error("Admin dashboard not found.");
  }

  const welcomeHeading =
    dashboard.querySelector(".admin-welcome h2");

  if (welcomeHeading) {
    welcomeHeading.textContent =
      "Welcome, " + (profile.full_name || "Administrator");
  }

  dashboard.style.display = "block";

  if (loginSection) {
    loginSection.style.display = "none";
  }

  await loadAgentApplications();

  await loadAdminBusinessOverview();

  console.log("Super Admin dashboard loaded.");

  return true;
}
// =====================================
// AGENT DASHBOARD DEMO ACTIONS
// =====================================

const agentButtons =
  document.querySelectorAll("[data-agent-action]");

const agentMessage =
  document.getElementById("agentDashboardMessage");

agentButtons.forEach(function (button) {

  button.addEventListener("click", function () {

    const action = button.dataset.agentAction;

    if (action === "Continue Customer Purchase") {

      const phoneInput =
        document.getElementById("agentCustomerPhone");

      const phone = phoneInput.value.trim();

      if (!/^0[789][01]\d{8}$/.test(phone)) {

        agentMessage.style.color = "#DC2626";

        agentMessage.textContent =
          "Please enter a valid Nigerian phone number.";

        phoneInput.focus();

        return;
      }

      agentMessage.style.color = "#087B5B";

agentMessage.textContent =
  "Customer number accepted. Select Data or Airtime below to continue.";

document.getElementById("agentDataPurchase")
  ?.scrollIntoView({ behavior: "smooth", block: "start" });

const purchaseFor = document.getElementById("agentDataPurchaseFor");

if (purchaseFor) {
  purchaseFor.value = "customer";
}

const airtimePurchaseFor =
  document.getElementById("agentAirtimePurchaseFor");

if (airtimePurchaseFor) {
  airtimePurchaseFor.value = "customer";
}

const dataPhone = document.getElementById("agentDataPhone");

if (dataPhone) {
  dataPhone.value = phone;
}

const airtimePhone = document.getElementById("agentAirtimePhone");

if (airtimePhone) {
  airtimePhone.value = phone;
}

return;
    }

    agentMessage.style.color = "#087B5B";

   if (action === "Fund Wallet") {
  document.getElementById("agentFundWalletButton")
    ?.click();
}

   else if (action === "Buy Data") {
  const dataForm = document.getElementById("agentDataPurchase");

  if (dataForm) {
    dataForm.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

   else if (action === "Buy Airtime") {
  document.getElementById("agentAirtimePurchase")
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
}
    else if (action === "Electricity") {
  agentMessage.style.color = "#DC2626";
  agentMessage.textContent =
    "Electricity bill payment is not available yet. Please check back soon.";
}

else if (action === "Cable TV") {
  agentMessage.style.color = "#DC2626";
  agentMessage.textContent =
    "Cable TV subscription is not available yet. Please check back soon.";
}
  
else if (action === "Notifications") {
  const panel = document.getElementById("agentNotificationsPanel");

  if (panel) {
    panel.style.display = "block";
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    loadAgentNotifications();
  }
}
    else if (action === "Profile Settings") {
  const panel = document.getElementById("agentProfileSettingsPanel");

  if (panel) {
    panel.style.display = "block";
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
    loadAgentProfileSettings();
  }
}
  });

});

// =====================================
// LOAD AGENT NOTIFICATIONS
// =====================================

async function loadAgentNotifications() {
  const panel = document.getElementById("agentNotificationsPanel");
  const list = document.getElementById("agentNotificationsList");

  if (!panel || !list) return;

  list.textContent = "Loading notifications...";

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      list.textContent = "Please login to view notifications.";
      return;
    }

    const { data: notifications, error } = await supabaseClient
      .from("notifications")
      .select("id, title, message, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error) throw error;

    list.innerHTML = "";

    if (!notifications || notifications.length === 0) {
      list.textContent = "You have no notifications yet.";
      return;
    }

    notifications.forEach(function (item) {
      const card = document.createElement("div");
      card.className = "agent-notification-item";

      const title = document.createElement("h4");
      title.textContent = item.title || "Notification";

      const message = document.createElement("p");
      message.textContent = item.message || "";

      const date = document.createElement("small");
      date.textContent = new Date(item.created_at).toLocaleString();

      card.append(title, message, date);

      if (!item.is_read) {
        const readButton = document.createElement("button");
        readButton.type = "button";
        readButton.textContent = "Mark as Read";

        readButton.addEventListener("click", async function () {
          readButton.disabled = true;

          const { error: updateError } = await supabaseClient
            .from("notifications")
            .update({ is_read: true })
            .eq("id", item.id)
            .eq("user_id", user.id);

          if (updateError) {
            console.error(updateError);
            readButton.disabled = false;
            readButton.textContent = "Could not update. Try again";
            return;
          }

          loadAgentNotifications();
        });

        card.appendChild(readButton);
      } else {
        const readStatus = document.createElement("small");
        readStatus.textContent = "Read";
        card.appendChild(readStatus);
      }

      list.appendChild(card);
    });

  } catch (error) {
    console.error("Agent notifications error:", error);
    list.textContent = "Unable to load notifications. Please try again.";
  }
}

// Close notifications
document.getElementById("agentCloseNotifications")
  ?.addEventListener("click", function () {
    const panel = document.getElementById("agentNotificationsPanel");
    if (panel) panel.style.display = "none";
  });

// =====================================
// LOAD AGENT PROFILE SETTINGS
// =====================================

async function loadAgentProfileSettings() {
  const message = document.getElementById("agentProfileMessage");

  try {
    message.textContent = "Loading your profile...";

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please login again.");
    }

    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("full_name, phone, role, account_status")
      .eq("id", user.id)
      .maybeSingle();

    if (error) throw error;

    if (!profile || profile.role !== "agent") {
      throw new Error("Agent profile could not be verified.");
    }

    document.getElementById("agentProfileName").value =
      profile.full_name || "";

    document.getElementById("agentProfilePhone").value =
      profile.phone || "";

    document.getElementById("agentProfileEmail").value =
      user.email || "";

    document.getElementById("agentProfileRole").value =
      profile.role || "";

    document.getElementById("agentProfileStatus").value =
      profile.account_status || "";

    message.textContent = "Your profile loaded successfully.";
    message.style.color = "#087B5B";

  } catch (error) {
    console.error("Agent profile error:", error);

    message.textContent =
      error.message || "Unable to load your profile.";

    message.style.color = "#DC2626";
  }
}

// Close Agent Profile
document.getElementById("agentCloseProfileSettings")
  ?.addEventListener("click", function () {
    document.getElementById("agentProfileSettingsPanel").style.display = "none";
  });

// =====================================
// LOAD AGENT APPLICATIONS
// =====================================

async function loadAgentApplications() {
  const tableBody = document.getElementById("agentApplicationsBody");
  const adminMessage = document.getElementById("adminDashboardMessage");

  if (!tableBody) return;

  tableBody.innerHTML = `
    <tr>
      <td colspan="4" class="admin-empty">
        Loading agent applications...
      </td>
    </tr>
  `;

  try {
    const { data: applications, error } = await supabaseClient
      .from("agent_applications")
      .select("id, user_id, business_name, business_address, status, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!applications || applications.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" class="admin-empty">
            No agent applications available yet.
          </td>
        </tr>
      `;
      return;
    }

    const userIds = [...new Set(applications.map(app => app.user_id))];

    const { data: profiles, error: profileError } = await supabaseClient
      .from("profiles")
      .select("id, full_name, phone, account_status")
      .in("id", userIds);

    if (profileError) throw profileError;

    const profileMap = new Map(
      (profiles || []).map(profile => [profile.id, profile])
    );

    tableBody.innerHTML = "";

    applications.forEach(app => {
      const profile = profileMap.get(app.user_id);
      const row = document.createElement("tr");

      const nameCell = document.createElement("td");
      const phoneCell = document.createElement("td");
      const statusCell = document.createElement("td");
      const actionCell = document.createElement("td");

      const name = document.createElement("strong");
      name.textContent = profile?.full_name || "Unknown Applicant";
      nameCell.appendChild(name);

      const business = document.createElement("small");
      business.textContent =
        (app.business_name || "No business name") +
        " — " +
        (app.business_address || "No address");
      nameCell.appendChild(document.createElement("br"));
      nameCell.appendChild(business);

      phoneCell.textContent = profile?.phone || "Not available";
      statusCell.textContent = app.status;

      if (app.status === "pending") {
        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.textContent = "Approve";
        approveButton.className = "profile-button";

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.textContent = "Reject";
        rejectButton.className = "profile-button";

        approveButton.addEventListener("click", () => {
          reviewAgentApplication(app.id, "approved");
        });

        rejectButton.addEventListener("click", () => {
          reviewAgentApplication(app.id, "rejected");
        });

        actionCell.append(approveButton, rejectButton);
      } else {
        actionCell.textContent = "Reviewed";
      }

      row.append(nameCell, phoneCell, statusCell, actionCell);
      tableBody.appendChild(row);
    });

  } catch (error) {
    console.error("Agent applications error:", error);

    tableBody.innerHTML = `
      <tr>
        <td colspan="4" class="admin-empty">
          Could not load agent applications. Please try again.
        </td>
      </tr>
    `;

    if (adminMessage) {
      adminMessage.style.color = "#DC2626";
      adminMessage.textContent =
        "Agent applications could not be loaded: " + error.message;
    }
  }
}


// =====================================
// APPROVE OR REJECT AGENT
// =====================================

async function reviewAgentApplication(applicationId, decision) {
  const adminMessage = document.getElementById("adminDashboardMessage");

  const actionText =
    decision === "approved" ? "approve" : "reject";

  if (!confirm("Are you sure you want to " + actionText + " this application?")) {
    return;
  }

  try {
    if (adminMessage) {
      adminMessage.style.color = "#087B5B";
      adminMessage.textContent = "Processing application...";
    }

    const { data, error } = await supabaseClient.rpc(
      "review_agent_application",
      {
        application_id: applicationId,
        decision: decision
      }
    );

    if (error) throw error;

    if (!data || !data.success) {
      throw new Error("The application review was not completed.");
    }


    if (adminMessage) {
      adminMessage.style.color = "#087B5B";
      adminMessage.textContent =
        decision === "approved"
          ? "Agent application approved successfully!"
          : "Agent application rejected successfully.";
    }

    await loadAgentApplications();

  } catch (error) {
    console.error("Agent review error:", error);

    if (adminMessage) {
      adminMessage.style.color = "#DC2626";
      adminMessage.textContent =
        "Could not review application: " + error.message;
    }
  }
}

// =====================================
// ADMIN DASHBOARD DEMO ACTIONS
// =====================================

const adminButtons =
  document.querySelectorAll("[data-admin-action]");

const adminMessage =
  document.getElementById("adminDashboardMessage");

adminButtons.forEach(function (button) {

  button.addEventListener("click", function () {

    const action = button.dataset.adminAction;

        
if (action === "Agents") {

  const panel = document.getElementById("adminAgentsPanel");

  if (panel) {
    panel.style.display = "block";
    loadAdminAgents();

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}


if (action === "Customers") {

  const panel = document.getElementById("adminCustomersPanel");

  if (panel) {
    panel.style.display = "block";
    loadAdminCustomers();

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}

if (action === "Transactions") {

  const panel = document.getElementById("adminTransactionsPanel");

  if (panel) {
    panel.style.display = "block";

    loadAdminTransactions();

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}

if (action === "Wallets") {

  const panel = document.getElementById("adminWalletsPanel");

  if (panel) {
    panel.style.display = "block";

    loadAdminWalletRequests();

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}

if (action === "Pricing") {

  const panel = document.getElementById("adminDataPricingPanel");

  if (panel) {
    panel.style.display = "block";

    loadAdminDataPricing();

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}

if (action === "Reports") {

  const panel = document.getElementById("adminReportsPanel");

  if (panel) {
    panel.style.display = "block";

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}
  if (action === "Notifications") {

  const panel = document.getElementById(
    "adminNotificationsPanel"
  );

  if (panel) {
    panel.style.display = "block";

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    loadAdminNotificationUsers();

loadAdminNotificationHistory();
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}
    
    // =====================================
// BUSINESS SETTINGS
// =====================================

if (action === "Business Settings") {

  const panel = document.getElementById(
    "adminBusinessSettingsPanel"
  );

  if (panel) {
    panel.style.display = "block";

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    loadAdminBusinessSettings();
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}
    
    // =====================================
// ADMIN SECURITY SETTINGS
// =====================================

if (action === "Security") {

  const panel = document.getElementById(
    "adminSecuritySettingsPanel"
  );

  if (panel) {
    panel.style.display = "block";

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}
    
    // ADMIN PROFILE SETTINGS
if (action === "Profile") {

  const panel = document.getElementById(
    "adminProfileSettingsPanel"
  );

  if (panel) {
    panel.style.display = "block";
    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    loadAdminProfile();
  }

  if (adminMessage) {
    adminMessage.textContent = "";
  }

  return;
}
    
  });

});


// =====================================
// ENGLISH AND HAUSA LANGUAGE SWITCH
// =====================================

const languageToggle =
  document.getElementById("languageToggle");

let currentLanguage = "en";

function changeLanguage(language) {

  currentLanguage = language;

  const translatableElements =
    document.querySelectorAll("[data-en][data-ha]");

  translatableElements.forEach(function (element) {

    element.textContent = element.getAttribute(
      language === "ha" ? "data-ha" : "data-en"
    );

  });

  document.documentElement.lang = language;

  if (languageToggle) {
    languageToggle.textContent =
      language === "en" ? "Hausa" : "English";
  }

}

if (languageToggle) {

  languageToggle.addEventListener("click", function () {

    const newLanguage =
      currentLanguage === "en" ? "ha" : "en";

    changeLanguage(newLanguage);

  });

}


// =====================================
// UNIVERSAL LOGOUT
// CUSTOMER, AGENT & ADMIN
// =====================================

async function performLogout(button, role) {

  if (button) {
    button.disabled = true;
    button.textContent = "Logging out...";
  }

  try {

    const { error } =
      await supabaseClient.auth.signOut();

    if (error) throw error;

    // HIDE ALL PRIVATE DASHBOARDS
    hideAllDashboards();

    // RESTORE PUBLIC HOMEPAGE
    document.body.classList.remove("logged-in");

    // SHOW LOGIN SECTION
    const loginSection =
      document.getElementById("login");

    if (loginSection) {
      loginSection.style.display = "block";

      loginSection.scrollIntoView({
        behavior: "smooth"
      });
    }

    // SUCCESS MESSAGE
    const loginMessage =
      document.getElementById("loginMessage");

    if (loginMessage) {
      loginMessage.style.color = "#087B5B";
      loginMessage.textContent =
        "You have successfully logged out.";
    }

    console.log(role + " logged out successfully.");

  } catch (error) {

    console.error("Logout error:", error);

    alert("Logout failed. Please try again.");

  } finally {

    if (button) {
      button.disabled = false;
      button.textContent = "Logout";
    }

  }

}


// CUSTOMER LOGOUT
const customerLogout =
  document.getElementById("customerLogout");

if (customerLogout) {
  customerLogout.addEventListener("click", function () {
    performLogout(customerLogout, "Customer");
  });
}


// AGENT LOGOUT
const agentLogout =
  document.getElementById("agentLogout");

if (agentLogout) {
  agentLogout.addEventListener("click", function () {
    performLogout(agentLogout, "Agent");
  });
}


// ADMIN LOGOUT
const adminLogout =
  document.getElementById("adminLogout");

if (adminLogout) {
  adminLogout.addEventListener("click", function () {
    performLogout(adminLogout, "Admin");
  });
}


// =====================================
// SECURE ADMIN DATA PLANS IMPORT
// =====================================

const adminImportPlansButton =
  document.getElementById("adminImportPlansButton");

if (adminImportPlansButton) {

  adminImportPlansButton.addEventListener("click", async function () {

    const message =
      document.getElementById("adminDashboardMessage");

    if (!confirm(
      "Import all available data plans from Paybeta Sandbox? All new plans will remain inactive."
    )) {
      return;
    }

    adminImportPlansButton.disabled = true;
    adminImportPlansButton.textContent = "Importing Plans...";

    if (message) {
      message.style.color = "#087B5B";
      message.textContent = "Please wait. Fetching data plans...";
    }

    try {

      const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

      if (sessionError) throw sessionError;

      if (!sessionData.session) {
        throw new Error("Please login as Admin first.");
      }

      const { data, error } =
        await supabaseClient.functions.invoke(
          "admin-import-data-plans",
          {
            body: {}
          }
        );

     
if (error) {
  let details = "";

  try {
    const response = error.context
      ? await error.context.json()
      : null;

    if (response) {
      details = [
        response.message,
        response.error
      ].filter(Boolean).join(" — ");
    }
  } catch (e) {
    console.log("Could not read import error:", e);
  }

  throw new Error(
    details || error.message || "Import failed."
  );
}


      if (!data || !data.success) {
        throw new Error(data?.message || "Import was unsuccessful.");
      }

      if (message) {
        message.style.color = "#087B5B";

        message.textContent =
          "Import successful! " +
          data.inserted_count +
          " new plans added. " +
          data.existing_count +
          " existing plans preserved. " +
          "Total fetched: " +
          data.fetched_count +
          ". All plans remain inactive.";
      }

      adminImportPlansButton.textContent = "Import Completed ✓";

    } catch (error) {

      console.error("Data plans import error:", error);

      if (message) {
        message.style.color = "#DC2626";
        message.textContent =
          "Import failed: " + error.message;
      }

      adminImportPlansButton.textContent = "Try Import Again";

    } finally {

      adminImportPlansButton.disabled = false;

    }

  });

}


// =====================================
// ADMIN DATA PLANS MANAGEMENT
// =====================================

const loadAdminDataPlansButton =
  document.getElementById("loadAdminDataPlansButton");

const adminDataPlansBody =
  document.getElementById("adminDataPlansBody");

const adminDataPlansMessage =
  document.getElementById("adminDataPlansMessage");

// Escape text before displaying database values.
function escapePlanHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char];
  });
}

// Load plans from Supabase.
async function loadAdminDataPlans() {
  if (!adminDataPlansBody) return;

  loadAdminDataPlansButton.disabled = true;
  loadAdminDataPlansButton.textContent = "Loading Plans...";

  adminDataPlansMessage.textContent =
    "Loading data plans from database...";

  try {
    const { data, error } =
      await supabaseClient.rpc("admin_list_data_plans");

    if (error) throw error;

    if (!Array.isArray(data) || data.length === 0) {
      adminDataPlansBody.innerHTML = `
        <tr>
          <td colspan="7" class="admin-empty">
            No data plans found.
          </td>
        </tr>
      `;

      adminDataPlansMessage.textContent =
        "No data plans are available.";

      return;
    }

    adminDataPlansBody.innerHTML = data.map(function (plan) {
      return `
        <tr data-plan-id="${escapePlanHTML(plan.id)}">

          <td>${escapePlanHTML(plan.network)}</td>

          <td>
            <strong>${escapePlanHTML(plan.plan_name)}</strong>
            <small>${escapePlanHTML(plan.data_size)}</small>
            <small>${escapePlanHTML(plan.validity || "")}</small>
          </td>

          <td>
            ₦${Number(plan.provider_cost).toFixed(2)}
          </td>

          <td>
            <input
              type="number"
              class="admin-plan-agent-price"
              value="${Number(plan.agent_price)}"
              min="${Number(plan.provider_cost)}"
              step="0.01"
              required
              aria-label="Agent price"
            >
          </td>

          <td>
            <input
              type="number"
              class="admin-plan-customer-price"
              value="${Number(plan.customer_price)}"
              min="${Number(plan.agent_price)}"
              step="0.01"
              required
              aria-label="Customer price"
            >
          </td>

          <td>
            <label>
              <input
                type="checkbox"
                class="admin-plan-active"
                ${plan.is_active ? "checked" : ""}
              >
              ${plan.is_active ? "Active" : "Inactive"}
            </label>
          </td>

          <td>
            <button type="button" class="admin-save-plan">
              Save
            </button>
          </td>

        </tr>
      `;
    }).join("");

    adminDataPlansMessage.textContent =
      "Successfully loaded " + data.length + " data plans.";

  } catch (error) {
    console.error("Admin data plans loading error:", error);

    adminDataPlansMessage.textContent =
      "Could not load plans: " + error.message;

  } finally {
    loadAdminDataPlansButton.disabled = false;
    loadAdminDataPlansButton.textContent = "📋 Load Data Plans";
  }
}

// Load button.
if (loadAdminDataPlansButton) {
  loadAdminDataPlansButton.addEventListener(
    "click",
    loadAdminDataPlans
  );
}

// Save individual plan.
if (adminDataPlansBody) {
  adminDataPlansBody.addEventListener("click", async function (event) {

    const saveButton = event.target.closest(".admin-save-plan");

    if (!saveButton) return;

    const row = saveButton.closest("tr");

    const planId = row.dataset.planId;

    const agentInput =
      row.querySelector(".admin-plan-agent-price");

    const customerInput =
      row.querySelector(".admin-plan-customer-price");

    const activeInput =
      row.querySelector(".admin-plan-active");

    const agentPrice = Number(agentInput.value);
    const customerPrice = Number(customerInput.value);

    const providerCost = Number(
      row.children[2].textContent.replace(/[₦,]/g, "")
    );

    if (
      !Number.isFinite(agentPrice) ||
      !Number.isFinite(customerPrice) ||
      agentPrice < providerCost ||
      customerPrice < agentPrice
    ) {
      adminDataPlansMessage.textContent =
        "Invalid prices. Provider Cost must be less than or equal to Agent Price, and Agent Price must be less than or equal to Customer Price.";

      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    adminDataPlansMessage.textContent =
      "Saving plan changes...";

    try {
      const { error } = await supabaseClient.rpc(
        "admin_update_data_plan",
        {
          p_plan_id: planId,
          p_agent_price: agentPrice,
          p_customer_price: customerPrice,
          p_is_active: activeInput.checked
        }
      );

      if (error) throw error;

      adminDataPlansMessage.textContent =
        "Plan updated successfully!";

      await loadAdminDataPlans();

    } catch (error) {
      console.error("Admin plan update error:", error);

      adminDataPlansMessage.textContent =
        "Could not update plan: " + error.message;

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save";
    }

  });
}

// =====================================
// ADMIN BULK DATA PRICE MANAGEMENT
// =====================================

const applyBulkPricesButton =
  document.getElementById("applyBulkPricesButton");

if (applyBulkPricesButton) {
  applyBulkPricesButton.addEventListener("click", async function () {

    const network =
      document.getElementById("bulkPriceNetwork").value;

    const agentMarkup =
      Number(document.getElementById("bulkAgentMarkup").value);

    const customerMarkup =
      Number(document.getElementById("bulkCustomerMarkup").value);

    const message =
      document.getElementById("bulkPriceMessage");

    if (
      !Number.isFinite(agentMarkup) ||
      !Number.isFinite(customerMarkup) ||
      agentMarkup < 0 ||
      customerMarkup < agentMarkup
    ) {
      message.style.color = "#DC2626";
      message.textContent =
        "Invalid markup. Customer markup must be equal to or greater than Agent markup.";
      return;
    }

    const networkName = network || "ALL NETWORKS";

    const confirmed = confirm(
      "WARNING!\n\n" +
      "You are about to update prices for: " + networkName + "\n\n" +
      "Agent Markup: ₦" + agentMarkup.toFixed(2) + "\n" +
      "Customer Markup: ₦" + customerMarkup.toFixed(2) + "\n\n" +
      "All matching plans will receive these prices.\n" +
      "Their activation status will NOT change.\n\n" +
      "Do you want to continue?"
    );

    if (!confirmed) return;

    applyBulkPricesButton.disabled = true;
    applyBulkPricesButton.textContent = "Updating Prices...";

    message.style.color = "#087B5B";
    message.textContent = "Updating data plan prices...";

    try {

      const { data, error } = await supabaseClient.rpc(
        "admin_bulk_update_data_prices",
        {
          p_network: network || null,
          p_agent_markup: agentMarkup,
          p_customer_markup: customerMarkup
        }
      );

      if (error) throw error;

      message.textContent =
        "Success! Prices updated for " + data +
        " data plans. Activation status remains unchanged.";

      // Refresh the displayed plans.
      if (typeof loadAdminDataPlans === "function") {
        await loadAdminDataPlans();
      }

    } catch (error) {

      console.error("Bulk price update error:", error);

      message.style.color = "#DC2626";
      message.textContent =
        "Bulk price update failed: " + error.message;

    } finally {

      applyBulkPricesButton.disabled = false;
      applyBulkPricesButton.textContent = "Apply Bulk Prices";

    }

  });
}


// =====================================
// CUSTOMER & AGENT DATA PURCHASE
// SUPABASE + PAYBETA SANDBOX
// SAFE TRANSACTION HANDLING
// =====================================

(function () {
  const customerBox = document.getElementById("customerDataPurchase");
  const agentBox = document.getElementById("agentDataPurchase");

  if (!customerBox && !agentBox) return;

  let availableDataPlans = [];
  let currentRole = null;
  let registeredPhone = "";

  // Purchase safety state
  let purchaseLocked = true;
  let purchaseSafetyCheckPassed = false;
 let processingPurchase = false;
let pendingReference = "";
let pendingDataReference = "";
  
  const customerButton = document.getElementById(
    "customerBuyDataButton"
  );

  const agentButton = document.getElementById(
    "agentBuyDataButton"
  );

  function formatDataPrice(price) {
    return Number(price).toLocaleString("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2
    });
  }

  function showDataMessage(id, message, isError = false) {
    const element = document.getElementById(id);
    if (!element) return;

    element.textContent = message;
    element.style.color = isError ? "#dc2626" : "#15803d";
  }

 function generateDataReference() {
  const uniquePart = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : Date.now() + "-" + Math.random().toString(36).slice(2);

  return "AL-" + uniquePart;
}

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

  function updatePurchaseButtons() {
    const disabled =
      purchaseLocked ||
      !purchaseSafetyCheckPassed ||
      processingPurchase;

    [customerButton, agentButton].forEach(button => {
      if (!button) return;

      button.disabled = disabled;

      if (processingPurchase) {
        button.textContent = "Processing...";
      } else if (purchaseLocked) {
        button.textContent = "Transaction Pending";
      } else if (!purchaseSafetyCheckPassed) {
        button.textContent = "Checking Wallet...";
      } else {
        button.textContent = "Continue to Buy Data";
      }
    });
  }

 //REFRESH PENDING DATA PURCHASE// 

async function refreshPendingDataPurchase() {
  purchaseSafetyCheckPassed = false;
  purchaseLocked = true;
  updatePurchaseButtons();

  const recoverButton = document.getElementById(
    "recoverDataPurchaseButton"
  );

  if (recoverButton) {
    recoverButton.style.display = "none";
  }

  const {
    data: sessionData,
    error: sessionError
  } = await supabaseClient.auth.getSession();

  if (sessionError) throw sessionError;

  const user = sessionData.session?.user;

  if (!user) {
    throw new Error("Please log in to continue.");
  }

  const { data: pendingTransaction, error } =
    await supabaseClient
      .from("service_transactions")
      .select(
        "id, reference, status, service_type, provider_submission_status, created_at"
      )
      .eq("user_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  if (error) throw error;

  if (pendingTransaction) {
    purchaseLocked = true;
   pendingDataReference = pendingTransaction.reference || "";
pendingReference = pendingDataReference;

    const pendingService =
      pendingTransaction.service_type === "airtime"
        ? "Airtime"
        : pendingTransaction.service_type === "data"
          ? "Data"
          : "wani sabis";

    // Show Data Recovery only for eligible pending Data transactions.
    const recoverableStatuses = [
      "not_sent",
      "sending",
      "submitted",
      "unknown"
    ];

    const canRecoverData =
      pendingTransaction.service_type === "data" &&
      pendingTransaction.status === "pending" &&
      recoverableStatuses.includes(
        String(
          pendingTransaction.provider_submission_status || ""
        ).toLowerCase()
      );

    if (recoverButton) {
      recoverButton.style.display =
        canRecoverData ? "inline-block" : "none";
    }

    const message =
      `Kana da wata ${pendingService} transaction da ake jiran tabbatarwa. ` +
      "Kada ka sake yin wani purchase tukuna. Reference: " +
      pendingReference;

    showDataMessage("customerDataMessage", message, true);
    showDataMessage("agentDataMessage", message, true);

  } else {
    purchaseLocked = false;
    pendingDataReference = "";

    if (recoverButton) {
      recoverButton.style.display = "none";
    }
  }

  purchaseSafetyCheckPassed = true;
  updatePurchaseButtons();

  return !pendingTransaction;
}



  // =====================================
  // RENDER DATA PLANS
  // =====================================

  function renderDataPlans(role) {
    const networkId = role === "agent"
      ? "agentDataNetwork"
      : "customerDataNetwork";

    const planId = role === "agent"
      ? "agentDataPlan"
      : "customerDataPlan";

    const priceId = role === "agent"
      ? "agentDataPrice"
      : "customerDataPrice";

    const networkSelect = document.getElementById(networkId);
    const planSelect = document.getElementById(planId);
    const priceDisplay = document.getElementById(priceId);

    if (!networkSelect || !planSelect || !priceDisplay) return;

    const selectedNetwork = networkSelect.value;

    planSelect.innerHTML =
      '<option value="">Select a data plan</option>';

    priceDisplay.textContent = "Price: ₦0.00";

    if (!selectedNetwork) return;

    const filteredPlans = availableDataPlans.filter(
      plan => plan.network === selectedNetwork
    );

    if (filteredPlans.length === 0) {
      planSelect.innerHTML =
        '<option value="">No active plans available</option>';
      return;
    }

    filteredPlans.forEach(plan => {
      const option = document.createElement("option");

      option.value = plan.id;
      option.textContent =
        `${plan.plan_name} - ${plan.data_size} - ${plan.validity} - ${formatDataPrice(plan.price)}`;

      planSelect.appendChild(option);
    });
  }

  function updateSelectedPrice(role) {
    const planId = role === "agent"
      ? "agentDataPlan"
      : "customerDataPlan";

    const priceId = role === "agent"
      ? "agentDataPrice"
      : "customerDataPrice";

    const select = document.getElementById(planId);
    const display = document.getElementById(priceId);

    if (!select || !display) return;

    const plan = availableDataPlans.find(
      item => item.id === select.value
    );

    display.textContent = plan
      ? `Price: ${formatDataPrice(plan.price)}`
      : "Price: ₦0.00";
  }

  // =====================================
  // AGENT PHONE MODE
  // =====================================

  function updateAgentPhoneMode() {
    const purchaseFor = document.getElementById(
      "agentDataPurchaseFor"
    );

    const phoneInput = document.getElementById("agentDataPhone");

    if (!purchaseFor || !phoneInput) return;

    const buyingForSelf = purchaseFor.value === "self";

    phoneInput.value = buyingForSelf ? registeredPhone : "";
    phoneInput.readOnly = buyingForSelf;

    phoneInput.placeholder = buyingForSelf
      ? "Your registered phone number"
      : "Enter customer's phone number";
  }

  // =====================================
  // LOAD USER AND DATA PLANS
  // =====================================

  async function loadCustomerOrAgentDataPlans() {
    try {
      purchaseSafetyCheckPassed = false;
      purchaseLocked = true;
      updatePurchaseButtons();

      const {
        data: sessionData,
        error: sessionError
      } = await supabaseClient.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) return;

      const { data: profile, error: profileError } =
        await supabaseClient
          .from("profiles")
          .select("role, account_status, phone")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      currentRole = profile.role;
      registeredPhone = profile.phone || "";

      if (profile.account_status !== "active") {
        return;
      }

      if (
        currentRole !== "customer" &&
        currentRole !== "agent"
      ) {
        return;
      }

      // Check pending transactions before enabling purchases.
      await refreshPendingDataPurchase();

      const { data, error } =
        await supabaseClient.rpc("get_available_data_plans");

      if (error) throw error;

      availableDataPlans = data || [];

      if (customerBox) {
        customerBox.style.display =
          currentRole === "customer" ? "" : "none";
      }

      if (currentRole === "customer") {
  const phoneInput =
    document.getElementById("customerDataPhone");

  if (phoneInput) {
    phoneInput.value = "";
    phoneInput.readOnly = false;
    phoneInput.removeAttribute("readonly");
    phoneInput.placeholder = "Enter recipient's phone number";
  }
}

      if (currentRole === "agent") {
        updateAgentPhoneMode();
      }

      renderDataPlans(currentRole);

      if (availableDataPlans.length === 0) {
        showDataMessage(
          currentRole === "agent"
            ? "agentDataMessage"
            : "customerDataMessage",
          "No active data plans are available yet."
        );
      }

    } catch (error) {
      console.error("Data plans loading error:", error);

      purchaseSafetyCheckPassed = false;
      purchaseLocked = true;
      updatePurchaseButtons();

      showDataMessage(
        "customerDataMessage",
        "Unable to verify transaction status. Purchases are temporarily disabled. Please refresh.",
        true
      );

      showDataMessage(
        "agentDataMessage",
        "Unable to verify transaction status. Purchases are temporarily disabled. Please refresh.",
        true
      );
    }
  }
  
// =====================================
// RECOVER PENDING DATA TRANSACTION
// =====================================

async function recoverUnsentDataPurchase() {
  if (processingPurchase) return;

  if (!purchaseSafetyCheckPassed) {
    showDataMessage(
      currentRole === "agent"
        ? "agentDataMessage"
        : "customerDataMessage",
      "Please wait. Transaction safety check is still running.",
      true
    );
    return;
  }

  if (!pendingDataReference) {
    showDataMessage(
      currentRole === "agent"
        ? "agentDataMessage"
        : "customerDataMessage",
      "No pending Data transaction reference was found.",
      true
    );
    return;
  }

  processingPurchase = true;

  const recoverButton = document.getElementById(
    "recoverDataPurchaseButton"
  );

  if (recoverButton) {
    recoverButton.disabled = true;
  }

  updatePurchaseButtons();

  try {
    const {
      data: sessionData,
      error: sessionError
    } = await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please log in again.");
    }

    // Load the exact pending Data transaction.
    const { data: pending, error } =
      await supabaseClient
        .from("service_transactions")
        .select(
          "id, reference, status, service_type, provider_submission_status"
        )
        .eq("user_id", user.id)
        .eq("reference", pendingDataReference)
        .eq("service_type", "data")
        .eq("status", "pending")
        .maybeSingle();

    if (error) throw error;

    if (!pending) {
      throw new Error(
        "The pending Data transaction was not found."
      );
    }

    // Only these states are eligible for safe recovery.
    const recoverableStatuses = [
      "not_sent",
      "sending",
      "submitted",
      "unknown"
    ];

    const submissionStatus = String(
      pending.provider_submission_status || ""
    ).toLowerCase();

    if (!recoverableStatuses.includes(submissionStatus)) {
      throw new Error(
        "Transaction is not eligible for recovery. Do not retry."
      );
    }

    // The Edge Function decides whether to submit once
    // or query the existing provider reference only.
    const { data, error: invokeError } =
      await supabaseClient.functions.invoke(
        "paybeta-data-purchase",
        {
          body: {
            transaction_id: pending.id
          }
        }
      );

    if (invokeError) throw invokeError;

    console.log("Data recovery response:", data);

    const message =
      data?.message ||
      "Recovery request submitted. Please wait for provider verification.";

    showDataMessage(
      currentRole === "agent"
        ? "agentDataMessage"
        : "customerDataMessage",
      message,
      data?.status === "failed"
    );

  } catch (error) {
    console.error("Data recovery error:", error);

    showDataMessage(
      currentRole === "agent"
        ? "agentDataMessage"
        : "customerDataMessage",
      error.message || "Recovery failed. Please contact support.",
      true
    );

  } finally {
    processingPurchase = false;

    if (recoverButton) {
      recoverButton.disabled = false;
    }

    try {
      await refreshPendingDataPurchase();
    } catch (refreshError) {
      console.error(
        "Data recovery refresh error:",
        refreshError
      );
    }

    updatePurchaseButtons();
  }
}

  // =====================================
  // NETWORK AND PLAN SELECTION
  // =====================================

  ["customerDataNetwork", "agentDataNetwork"].forEach(id => {
    const select = document.getElementById(id);

    if (select) {
      select.addEventListener("change", function () {
        renderDataPlans(
          id === "agentDataNetwork" ? "agent" : "customer"
        );
      });
    }
  });

  [
    { role: "customer", id: "customerDataPlan" },
    { role: "agent", id: "agentDataPlan" }
  ].forEach(item => {
    const select = document.getElementById(item.id);

    if (select) {
      select.addEventListener("change", function () {
        updateSelectedPrice(item.role);
      });
    }
  });

  const agentPurchaseFor = document.getElementById(
    "agentDataPurchaseFor"
  );

  if (agentPurchaseFor) {
    agentPurchaseFor.addEventListener(
      "change",
      updateAgentPhoneMode
    );
  }

  // =====================================
  // PROCESS DATA PURCHASE
  // =====================================

  async function processDataPurchase(role) {
    const messageId = role === "agent"
      ? "agentDataMessage"
      : "customerDataMessage";

    const planId = role === "agent"
      ? "agentDataPlan"
      : "customerDataPlan";

    const phoneId = role === "agent"
      ? "agentDataPhone"
      : "customerDataPhone";

    const networkId = role === "agent"
      ? "agentDataNetwork"
      : "customerDataNetwork";

    if (processingPurchase) return;

    if (!purchaseSafetyCheckPassed || purchaseLocked) {
      showDataMessage(
        messageId,
        "A previous transaction must be resolved before another purchase.",
        true
      );
      return;
    }

    if (currentRole !== role) {
      showDataMessage(
        messageId,
        "Please log in again.",
        true
      );
      return;
    }

    const plan = availableDataPlans.find(
      item => item.id ===
        document.getElementById(planId)?.value
    );

    const network =
      document.getElementById(networkId)?.value;

    const phone =
      document.getElementById(phoneId)?.value.trim();

    const purchaseFor = role === "agent"
      ? document.getElementById("agentDataPurchaseFor")?.value
      : "self";

    if (!network || !plan) {
      showDataMessage(
        messageId,
        "Please select a network and data plan.",
        true
      );
      return;
    }

    if (!phone || !/^\d{11}$/.test(phone)) {
      showDataMessage(
        messageId,
        "Enter a valid 11-digit Nigerian phone number.",
        true
      );
      return;
    }

  // Only agents buying for themselves must use
// their registered phone number.
    
if (
  role === "agent" &&
  purchaseFor === "self"
) {
  if (
    normalizePhone(phone).slice(-10) !==
    normalizePhone(registeredPhone).slice(-10)
  ) {
    showDataMessage(
      messageId,
      "For self-purchase, use your registered phone number.",
      true
    );
    return;
  }
}

    if (
      role === "agent" &&
      purchaseFor !== "self" &&
      purchaseFor !== "customer"
    ) {
      showDataMessage(
        messageId,
        "Invalid purchase option.",
        true
      );
      return;
    }

    const confirmed = window.confirm(
      `Confirm Data Purchase\n\n` +
      `Network: ${network}\n` +
      `Plan: ${plan.plan_name}\n` +
      `Phone: ${phone}\n` +
      `Amount: ${formatDataPrice(plan.price)}\n\n` +
      `Continue?`
    );
    
if (!confirmed) return;

// STEP: LOCK PURCHASE BUTTONS BEFORE PIN REQUEST
processingPurchase = true;
updatePurchaseButtons();

// STEP: REQUEST TRANSACTION PIN
const transactionPin = await requestTransactionPin(role);

if (!transactionPin) {
  processingPurchase = false;
  updatePurchaseButtons();

  showDataMessage(
    messageId,
    "Purchase cancelled. Transaction PIN was not entered.",
    true
  );
  return;
}

    let transactionCreated = false;
    let transactionReference = "";

    showDataMessage(
      messageId,
      "Creating your transaction. Please wait..."
    );

    try {
      
           // STEP 1: Create transaction and debit wallet.
      const reference = generateDataReference();

      const { data: createdData, error: createError } =
        await supabaseClient.rpc(
          "create_data_purchase_with_pin",
          {
            p_plan_id: plan.id,
            p_customer_phone: phone,
            p_purchase_for: purchaseFor,
            p_reference: reference,
            p_pin: transactionPin
          }
        );

      if (createError) {
        throw createError;
      }

      const created = Array.isArray(createdData)
        ? createdData[0]
        : createdData;

      // Handle Transaction PIN errors before checking transaction ID.
      if (created?.result_status === "pin_invalid") {
        showDataMessage(
          messageId,
          "Incorrect Transaction PIN. Please try again.",
          true
        );
        return;
      }

      if (created?.result_status === "pin_locked") {
        showDataMessage(
          messageId,
        "Too many incorrect attempts. Please try again after 15 minutes."
          true
        );
        return;
      }

      if (created?.result_status === "pin_not_set") {
        showDataMessage(
          messageId,
          "Please create your Transaction PIN before making purchases.",
          true
        );
        return;
      }

      if (!created || !created.result_transaction_id) {
        throw new Error(
          created?.result_message ||
          "Transaction could not be created."
        );
      }
      
      const transactionId =
        created.result_transaction_id;

      transactionReference =
        created.result_reference || reference;

      if (created.result_status !== "pending") {
        throw new Error(
          "Transaction is not in a valid pending state."
        );
      }

      // From this point onward, NEVER allow another purchase
      // until the database confirms success or failure.
      transactionCreated = true;
      purchaseLocked = true;
      pendingReference = transactionReference;
      updatePurchaseButtons();

      showDataMessage(
        messageId,
        "Wallet transaction created. Sending to Paybeta. Please do not close this page..."
      );

      // STEP 2: Submit existing transaction to Paybeta.
      const {
        data: providerResult,
        error: providerError
      } = await supabaseClient.functions.invoke(
        "paybeta-data-purchase",
        {
          body: {
            transaction_id: transactionId
          }
        }
      );

      if (providerError) {
        console.error(
          "Paybeta submission error:",
          providerError
        );

        showDataMessage(
          messageId,
          "Transaction is awaiting provider verification. Do not try again. Reference: " +
            transactionReference,
          true
        );

        return;
      }

      const status = String(
        providerResult?.status || ""
      ).toLowerCase();

     
if (status === "successful") {
  purchaseLocked = false;
  pendingReference = "";

  showDataMessage(
    messageId,
    "Data purchase successful! Reference: " +
      transactionReference
  );

  // Close the purchase form after successful purchase.
  const purchaseBox = role === "agent"
    ? agentBox
    : customerBox;

  if (purchaseBox) {
    purchaseBox.style.display = "none";
  }


      } else if (status === "failed") {
        purchaseLocked = false;
        pendingReference = "";

        showDataMessage(
          messageId,
          "Transaction failed. The automatic refund process has been initiated. Reference: " +
            transactionReference,
          true
        );

      } else {
        purchaseLocked = true;

        showDataMessage(
          messageId,
          "Transaction is pending. Do not purchase again. Reference: " +
            transactionReference,
          true
        );
      }

    } catch (error) {
      console.error("Data purchase error:", error);

      if (transactionCreated) {

        
        // Wallet may already have been debited.
        // Keep the purchase locked.
        purchaseLocked = true;

        showDataMessage(
          messageId,
          "Transaction status is uncertain. Do not purchase again. Reference: " +
            transactionReference,
          true
        );

      } else {
        // Check database again because a network error
        // may have happened after the RPC reached Supabase.
        try {
          await refreshPendingDataPurchase();

          showDataMessage(
            messageId,
            purchaseLocked
              ? "A transaction is awaiting verification. Do not purchase again. Reference: " +
                  pendingReference
              : error.message || "Unable to create transaction.",
            true
          );

        } catch (checkError) {
          purchaseSafetyCheckPassed = false;
          purchaseLocked = true;

          showDataMessage(
            messageId,
            "Unable to verify wallet transaction. Purchases are disabled for safety. Please refresh.",
            true
          );
        }
      }

    } finally {
      processingPurchase = false;
      updatePurchaseButtons();
    }
  }

  // =====================================
  // BUTTON EVENTS
  // =====================================

  if (customerButton) {
    customerButton.addEventListener("click", function () {
      processDataPurchase("customer");
    });
  }

  if (agentButton) {
    agentButton.addEventListener("click", function () {
      processDataPurchase("agent");
    });
  }

  const recoverDataButton = document.getElementById(
  "recoverDataPurchaseButton"
);

if (recoverDataButton) {
  recoverDataButton.addEventListener("click", function () {
    recoverUnsentDataPurchase();
  });
}
  // =====================================
  // INITIAL LOAD
  // =====================================

  updatePurchaseButtons();

  loadCustomerOrAgentDataPlans();

  supabaseClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_IN") {
      loadCustomerOrAgentDataPlans();
    }
  });

})();


// =====================================
// CUSTOMER & AGENT AIRTIME PURCHASE
// SUPABASE + PAYBETA SANDBOX
// SAFE TRANSACTION HANDLING
// =====================================

(function () {
  const customerBox = document.getElementById("customerAirtimePurchase");
  const agentBox = document.getElementById("agentAirtimePurchase");

  if (!customerBox && !agentBox) return;

  const customerButton = document.getElementById("customerBuyAirtimeButton");
  const agentButton = document.getElementById("agentBuyAirtimeButton");

  let currentRole = null;
  let registeredPhone = "";
  let purchaseLocked = true;
  let safetyCheckPassed = false;
  let processing = false;
  let pendingReference = "";
  let pendingTransactionId = "";
  let pendingServiceType = "";

  const money = amount =>
    Number(amount).toLocaleString("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2
    });

  function updateAirtimeAmountDisplay(role) {
  const inputId = role === "agent"
    ? "agentAirtimeAmount"
    : "customerAirtimeAmount";

  const displayId = role === "agent"
    ? "agentAirtimePrice"
    : "customerAirtimePrice";

  const input = document.getElementById(inputId);
  const display = document.getElementById(displayId);

  if (!input || !display) return;

  const amount = Number(input.value);

  display.textContent =
    Number.isSafeInteger(amount) && amount > 0
      ? "Face Value: " + money(amount)
      : "Face Value: " + money(0);
}

[
  { role: "customer", id: "customerAirtimeAmount" },
  { role: "agent", id: "agentAirtimeAmount" }
].forEach(item => {
  const input = document.getElementById(item.id);
  if (!input) return;

  input.addEventListener("input", () => {
    updateAirtimeAmountDisplay(item.role);
  });

  updateAirtimeAmountDisplay(item.role);
});
  
  function showMessage(role, message, isError = false) {
    const id = role === "agent"
      ? "agentAirtimeMessage"
      : "customerAirtimeMessage";

    const element = document.getElementById(id);
    if (!element) return;

    element.textContent = message;
    element.style.color = isError ? "#dc2626" : "#15803d";
  }

  function updateButtons() {
    const disabled =
      processing || purchaseLocked || !safetyCheckPassed;

    [customerButton, agentButton].forEach(button => {
      if (!button) return;

      button.disabled = disabled;

      button.textContent = processing
        ? "Processing..."
        : purchaseLocked
          ? "Transaction Pending"
          : !safetyCheckPassed
            ? "Checking Wallet..."
            : "Continue to Buy Airtime";
    });
  }

  function generateReference() {
    const uniquePart = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : Date.now() + "-" + Math.random().toString(36).slice(2);

    return "AL-" + uniquePart;
  }

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "");
  }

// =====================================
// CUSTOMER AND AGENT PENDING AIRTIME
// =====================================

async function refreshPendingAirtime() {
  safetyCheckPassed = false;
  purchaseLocked = true;
  updateButtons();

  const customerRecoverButton = document.getElementById(
    "recoverAirtimePurchaseButton"
  );

  const agentRecoverButton = document.getElementById(
    "recoverAgentAirtimePurchaseButton"
  );

  if (customerRecoverButton) {
    customerRecoverButton.style.display = "none";
  }

  if (agentRecoverButton) {
    agentRecoverButton.style.display = "none";
  }

  const { data: sessionData, error: sessionError } =
    await supabaseClient.auth.getSession();

  if (sessionError) throw sessionError;

  const user = sessionData.session?.user;

  if (!user) {
    throw new Error("Please log in to continue.");
  }

  const { data: pending, error } = await supabaseClient
    .from("service_transactions")
    .select(
      "id, reference, status, service_type, provider_submission_status, created_at"
    )
    .eq("user_id", user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;

  pendingTransactionId = pending?.id || "";
  pendingReference = pending?.reference || "";
  pendingServiceType = pending?.service_type || "";

  if (pending) {
    purchaseLocked = true;

    const pendingService =
      pending.service_type === "airtime"
        ? "Airtime"
        : pending.service_type === "data"
          ? "Data"
          : "wani sabis";

    const message =
      `Kana da wata ${pendingService} transaction da ake jiran tabbatarwa. ` +
      "Kada ka sake yin wani purchase tukuna. Reference: " +
      pendingReference;

    showMessage("customer", message, true);
    showMessage("agent", message, true);

    const recoverableStatuses = [
      "not_sent",
      "sending",
      "submitted",
      "unknown"
    ];

    if (
      pending.service_type === "airtime" &&
      recoverableStatuses.includes(
        pending.provider_submission_status
      )
    ) {
      if (currentRole === "customer" && customerRecoverButton) {
        customerRecoverButton.style.display = "block";
      }

      if (currentRole === "agent" && agentRecoverButton) {
        agentRecoverButton.style.display = "block";
      }
    }

  } else {
    purchaseLocked = false;
    pendingTransactionId = "";
    pendingReference = "";
    pendingServiceType = "";
  }

  safetyCheckPassed = true;
  updateButtons();

  return !pending;
}

  // =====================================
  // AGENT PHONE MODE
  // =====================================

  function updateAgentPhoneMode() {
    const purchaseFor =
      document.getElementById("agentAirtimePurchaseFor");

    const phoneInput =
      document.getElementById("agentAirtimePhone");

    if (!purchaseFor || !phoneInput) return;

    const buyingForSelf = purchaseFor.value === "self";

    phoneInput.value = buyingForSelf ? registeredPhone : "";
    phoneInput.readOnly = buyingForSelf;

    phoneInput.placeholder = buyingForSelf
      ? "Your registered phone number"
      : "Enter customer's phone number";
  }

  // =====================================
  // LOAD USER AND AIRTIME DASHBOARD
  // =====================================

  async function loadAirtimeDashboard() {
    try {
      safetyCheckPassed = false;
      purchaseLocked = true;
      updateButtons();

      const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) return;

      const { data: profile, error: profileError } =
        await supabaseClient
          .from("profiles")
          .select("role, account_status, phone")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      currentRole = profile.role;
      registeredPhone = profile.phone || "";

      if (profile.account_status !== "active") {
        throw new Error("Your account is not active.");
      }

      if (currentRole !== "customer" && currentRole !== "agent") {
        return;
      }

     if (customerBox) {
  customerBox.style.display =
    currentRole === "customer" ? "" : "none";
}

if (agentBox) {
  agentBox.style.display =
    currentRole === "agent" ? "" : "none";
}
      
      if (currentRole === "agent") {
        updateAgentPhoneMode();
      }

      await refreshPendingAirtime();

    } catch (error) {
      console.error("Airtime dashboard error:", error);

      safetyCheckPassed = false;
      purchaseLocked = true;
      updateButtons();

      showMessage(
        "customer",
        "Unable to verify transaction status. Airtime purchases are disabled for safety. Please refresh.",
        true
      );

      showMessage(
        "agent",
        "Unable to verify transaction status. Airtime purchases are disabled for safety. Please refresh.",
        true
      );
    }
  }

 
// =====================================
// RECOVER EXISTING AIRTIME TRANSACTION
// =====================================

async function recoverUnsentAirtimePurchase() {
  if (processing) return;

  if (
    !safetyCheckPassed ||
    !pendingTransactionId ||
    pendingServiceType !== "airtime"
  ) {
    alert("No eligible Airtime transaction is available for recovery.");
    return;
  }

  const confirmed = window.confirm(
    "RECOVER EXISTING AIRTIME TRANSACTION\n\n" +
    "Reference: " + pendingReference + "\n\n" +
    "The existing transaction will be checked.\n" +
    "A new purchase will only be attempted if it is confirmed unsent.\n\n" +
    "Continue?"
  );

  if (!confirmed) return;

  processing = true;
  updateButtons();

  const customerRecoverButton = document.getElementById(
    "recoverAirtimePurchaseButton"
  );

  const agentRecoverButton = document.getElementById(
    "recoverAgentAirtimePurchaseButton"
  );

  if (customerRecoverButton) customerRecoverButton.disabled = true;
  if (agentRecoverButton) agentRecoverButton.disabled = true;

  showMessage(
    currentRole,
    "Checking your existing Airtime transaction. Please wait..."
  );

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please log in again.");
    }

    // Verify the original transaction again.
    const { data: pending, error: pendingError } =
      await supabaseClient
        .from("service_transactions")
        .select(
          "id, reference, status, service_type, provider_submission_status"
        )
        .eq("id", pendingTransactionId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (pendingError) throw pendingError;

    const allowedStatuses = [
      "not_sent",
      "sending",
      "submitted",
      "unknown"
    ];

    if (
      !pending ||
      pending.status !== "pending" ||
      pending.service_type !== "airtime" ||
      !allowedStatuses.includes(
        pending.provider_submission_status
      )
    ) {
      throw new Error(
        "This transaction is no longer eligible for recovery. Please refresh and check its status."
      );
    }

    // The Edge Function decides:
    // not_sent = claim and submit once.
    // Other states = query only.
    const { data, error } =
      await supabaseClient.functions.invoke(
        "paybeta-airtime-purchase",
        {
          body: {
            transaction_id: pending.id
          }
        }
      );

    if (error) {
      console.error("AIRTIME RECOVERY INVOKE ERROR:", error);
      throw new Error(
        "Recovery response could not be confirmed. Your transaction remains locked. Reference: " +
        pending.reference
      );
    }

    console.log("AIRTIME RECOVERY RESULT:", data);

    const status = String(
      data?.status || ""
    ).toLowerCase();

    if (status === "successful" || status === "success") {
      showMessage(
        currentRole,
        "Airtime purchase successfully verified! Reference: " +
        pending.reference
      );

    } else if (status === "failed" || status === "failure") {
      showMessage(
        currentRole,
        "Paybeta confirmed that the Airtime purchase failed. Check your refund and transaction history. Reference: " +
        pending.reference,
        true
      );

    } else {
      showMessage(
        currentRole,
        "Transaction is still awaiting Paybeta confirmation. Do not purchase again. Reference: " +
        pending.reference,
        true
      );
    }

  } catch (error) {
    console.error("AIRTIME RECOVERY ERROR:", error);

    showMessage(
      currentRole,
      error.message || "Airtime recovery failed. Please contact support.",
      true
    );

  } finally {
    processing = false;

    try {
      await refreshPendingAirtime();
    } catch (error) {
      safetyCheckPassed = false;
      purchaseLocked = true;
      console.error("AIRTIME STATUS REFRESH ERROR:", error);
    }

    if (customerRecoverButton) {
      customerRecoverButton.disabled = false;
    }

    if (agentRecoverButton) {
      agentRecoverButton.disabled = false;
    }

    updateButtons();
  }
}


  
  // =====================================
  // PROCESS AIRTIME PURCHASE
  // =====================================

  async function processAirtimePurchase(role) {
    if (processing) return;

    if (!safetyCheckPassed || purchaseLocked) {
      showMessage(
        role,
        "A previous Airtime transaction must be resolved before another purchase.",
        true
      );
      return;
    }

    if (currentRole !== role) {
      showMessage(role, "Please log in again.", true);
      return;
    }

    const networkId = role === "agent"
      ? "agentAirtimeNetwork"
      : "customerAirtimeNetwork";

    const phoneId = role === "agent"
      ? "agentAirtimePhone"
      : "customerAirtimePhone";

    const amountId = role === "agent"
      ? "agentAirtimeAmount"
      : "customerAirtimeAmount";

    const network =
      document.getElementById(networkId)?.value;

    const phone =
      document.getElementById(phoneId)?.value.trim();

    const amount =
      Number(document.getElementById(amountId)?.value);

    const purchaseFor = role === "agent"
      ? document.getElementById("agentAirtimePurchaseFor")?.value
      : "self";

    if (!network) {
      showMessage(role, "Please select a network.", true);
      return;
    }

    if (!/^0[789][01]\d{8}$/.test(phone || "")) {
      showMessage(
        role,
        "Enter a valid 11-digit Nigerian phone number.",
        true
      );
      return;
    }

    if (
      !Number.isSafeInteger(amount) ||
      amount < 50
    ) {
      showMessage(
        role,
        "Enter a valid Airtime amount of at least ₦50.",
        true
      );
      return;
    }

    if (role === "agent" && purchaseFor === "self") {
      if (
        normalizePhone(phone).slice(-10) !==
        normalizePhone(registeredPhone).slice(-10)
      ) {
        showMessage(
          role,
          "For self-purchase, use your registered phone number.",
          true
        );
        return;
      }
    }

    if (
      role === "agent" &&
      purchaseFor !== "self" &&
      purchaseFor !== "customer"
    ) {
      showMessage(role, "Invalid purchase option.", true);
      return;
    }

    const confirmed = window.confirm(
      "Confirm Airtime Purchase\n\n" +
      "Network: " + network + "\n" +
      "Phone: " + phone + "\n" +
      "Face Value: " + money(amount) + "\n" +
      "Purchase For: " + purchaseFor + "\n\n" +
      "Your wallet will be charged using the active " +
      "Airtime price set by the Admin.\n\nContinue?"
    );

   if (!confirmed) return;

// STEP: LOCK PURCHASE BUTTONS BEFORE PIN REQUEST
processing = true;
updateButtons();

// STEP: REQUEST TRANSACTION PIN
const transactionPin = await requestTransactionPin(role);

if (!transactionPin) {
  processing = false;
  updateButtons();

  showMessage(
    role,
    "Purchase cancelled. Transaction PIN was not entered.",
    true
  );
  return;
}
    
    let transactionCreated = false;
    let transactionReference = "";

    showMessage(role, "Creating your Airtime transaction...");

    try {
      
           // STEP 1: Create transaction and debit wallet.
      const reference = generateReference();

      const { data: createdData, error: createError } =
        await supabaseClient.rpc(
          "create_airtime_purchase_with_pin",
          {
            p_network: network,
            p_amount: amount,
            p_customer_phone: phone,
            p_purchase_for: purchaseFor,
            p_reference: reference,
            p_pin: transactionPin
          }
        );

      if (createError) {
        throw createError;
      }

      const created = Array.isArray(createdData)
        ? createdData[0]
        : createdData;

      // Handle Transaction PIN errors.
      if (created?.result_status === "pin_invalid") {
        showMessage(
          role,
          "Incorrect Transaction PIN. Please try again.",
          true
        );
        return;
      }

      if (created?.result_status === "pin_locked") {
        showMessage(
          role,
          "Too many incorrect attempts. Please try again after 15 minutes."
          true
        );
        return;
      }

      if (created?.result_status === "pin_not_set") {
        showMessage(
          role,
          "Please create your Transaction PIN before making purchases.",
          true
        );
        return;
      }

      if (!created || !created.result_transaction_id) {
        throw new Error(
          created?.result_message ||
          "Airtime transaction could not be created."
        );
      }

      const transactionId = created.result_transaction_id;

      transactionReference =
        created.result_reference || reference;

      if (created.result_status !== "pending") {
        throw new Error(
          "Transaction is not in a valid pending state."
        );
      }

      // Wallet may already have been debited.
      transactionCreated = true;
      purchaseLocked = true;
      pendingReference = transactionReference;
      updateButtons();

    showMessage(
  role,
  "Your Airtime purchase is being processed. Please wait..."
);

      // STEP 2: Send to Paybeta Edge Function.
      const { data: providerResult, error: providerError } =
        await supabaseClient.functions.invoke(
          "paybeta-airtime-purchase",
          {
            body: {
              transaction_id: transactionId
            }
          }
        );

      if (providerError) {
        console.error("Paybeta Airtime error:", providerError);

        showMessage(
          role,
          "Airtime transaction is awaiting provider verification. Do not try again. Reference: " +
          transactionReference,
          true
        );

        return;
      }

      const status = String(
        providerResult?.status || ""
      ).toLowerCase();
      
if (status === "successful" || status === "success") {
  showMessage(
    role,
    "Airtime Purchase Successful! " +
    money(amount) +
    " airtime has been sent to " +
    phone +
    ". Reference: " +
    transactionReference
  );
  
      } else if (status === "failed" || status === "failure") {
        showMessage(
          role,
          "Airtime purchase failed. Automatic refund processing has been initiated. Reference: " +
          transactionReference,
          true
        );

      } else {
        showMessage(
          role,
          "Airtime transaction is pending. Do not purchase again. Reference: " +
          transactionReference,
          true
        );
      }

    } catch (error) {
      console.error("Airtime purchase error:", error);

      if (transactionCreated) {
        purchaseLocked = true;

        showMessage(
          role,
          "Transaction status is uncertain. Do not purchase again. Reference: " +
          transactionReference,
          true
        );

      } else {
        try {
          await refreshPendingAirtime();

          showMessage(
            role,
            purchaseLocked
              ? "Airtime transaction is awaiting verification. Do not purchase again. Reference: " +
                pendingReference
              : error.message || "Unable to create Airtime transaction.",
            true
          );

        } catch (checkError) {
          safetyCheckPassed = false;
          purchaseLocked = true;

          showMessage(
            role,
            "Unable to verify wallet transaction. Purchases are disabled for safety. Please refresh.",
            true
          );
        }
      }

    } finally {
      processing = false;

      try {
        await refreshPendingAirtime();
      } catch (error) {
        safetyCheckPassed = false;
        purchaseLocked = true;
        console.error("Airtime final status check:", error);
      }

      updateButtons();
    }
  }

  // =====================================
  // BUTTON EVENTS
  // =====================================

  if (customerButton) {
    customerButton.addEventListener("click", function () {
      processAirtimePurchase("customer");
    });
  }

  if (agentButton) {
    agentButton.addEventListener("click", function () {
      processAirtimePurchase("agent");
    });
  }

  
  // CUSTOMER AIRTIME RECOVERY BUTTON
  const customerRecoverButton = document.getElementById(
    "recoverAirtimePurchaseButton"
  );

  if (customerRecoverButton) {
    customerRecoverButton.addEventListener("click", function () {
      recoverUnsentAirtimePurchase();
    });
  }

  // AGENT AIRTIME RECOVERY BUTTON
  const agentRecoverButton = document.getElementById(
    "recoverAgentAirtimePurchaseButton"
  );

  if (agentRecoverButton) {
    agentRecoverButton.addEventListener("click", function () {
      recoverUnsentAirtimePurchase();
    });
  }
  const agentPurchaseFor =
    document.getElementById("agentAirtimePurchaseFor");

  if (agentPurchaseFor) {
    agentPurchaseFor.addEventListener(
      "change",
      updateAgentPhoneMode
    );
  }

  // =====================================
  // INITIAL LOAD AND SESSION CHANGES
  // =====================================

  updateButtons();
  loadAirtimeDashboard();

  supabaseClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_IN") {
      loadAirtimeDashboard();
    }
  });

})();

document.querySelectorAll(
  '[data-demo="Airtime Top-up"]'
).forEach(button => {
  button.addEventListener("click", function () {
    document.getElementById("customerAirtimePurchase")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  });
});

// =====================================
// REAL NOTIFICATIONS AND PROFILE SETTINGS
// CUSTOMER, AGENT AND ADMIN
// =====================================

let accountPanelOverlay = null;

function closeAccountPanel() {
  if (accountPanelOverlay) {
    accountPanelOverlay.remove();
    accountPanelOverlay = null;
  }
}

function createAccountPanel(title) {
  closeAccountPanel();

  const overlay = document.createElement("div");

  overlay.style.cssText = `
    position:fixed;
    inset:0;
    z-index:99999;
    background:rgba(0,0,0,.7);
    display:flex;
    align-items:center;
    justify-content:center;
    padding:15px;
    overflow-y:auto;
  `;

  const panel = document.createElement("div");

  panel.style.cssText = `
    background:#fff;
    color:#172033;
    width:100%;
    max-width:520px;
    max-height:85vh;
    overflow-y:auto;
    border-radius:14px;
    padding:20px;
    box-sizing:border-box;
  `;

  // PANEL HEADER
  const header = document.createElement("div");

  header.style.cssText = `
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:12px;
    margin-bottom:18px;
    padding-bottom:12px;
    border-bottom:1px solid #E5E7EB;
  `;

  const heading = document.createElement("h2");
  heading.textContent = title;

  heading.style.cssText = `
    margin:0;
    font-size:20px;
    font-weight:800;
    color:#071B3A;
  `;

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "✕";

  closeButton.style.cssText = `
    border:0;
    background:#F1F5F9;
    color:#071B3A;
    width:36px;
    height:36px;
    border-radius:8px;
    font-size:18px;
    cursor:pointer;
  `;

  closeButton.addEventListener("click", closeAccountPanel);

  header.appendChild(heading);
  header.appendChild(closeButton);

  panel.appendChild(header);

  overlay.appendChild(panel);

  overlay.addEventListener("click", function(event) {
    if (event.target === overlay) {
      closeAccountPanel();
    }
  });

  document.body.appendChild(overlay);

  accountPanelOverlay = overlay;

  return panel;
}


// =====================================
// PANEL MESSAGE
// =====================================

function panelMessage(content, message, isError = false) {

  let messageBox = content.querySelector(".account-panel-message");

  if (!messageBox) {
    messageBox = document.createElement("p");
    messageBox.className = "account-panel-message";

    messageBox.style.cssText = `
      padding:10px;
      border-radius:8px;
      font-size:13px;
      line-height:1.6;
    `;

    content.appendChild(messageBox);
  }

  messageBox.textContent = message;

  messageBox.style.color = isError ? "#DC2626" : "#087B5B";

  messageBox.style.background = isError ? "#FEF2F2" : "#ECFDF5";
}

// =====================================
// LOAD MY NOTIFICATIONS
// =====================================

async function openNotificationsPanel() {
  const content = createAccountPanel("My Notifications");

  panelMessage(content, "Loading your notifications...");

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please login again.");
    }

    const { data: notifications, error } =
      await supabaseClient
        .from("notifications")
        .select("id, title, message, is_read, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

    if (error) throw error;

    content.innerHTML = "";

    if (!notifications || notifications.length === 0) {
      panelMessage(content, "You do not have any notifications yet.");
      return;
    }

    const unreadCount = notifications.filter(
      item => !item.is_read
    ).length;

    panelMessage(
      content,
      "You have " + unreadCount + " unread notification(s)."
    );

    notifications.forEach(function (item) {
      const card = document.createElement("div");

      card.style.cssText = `
        padding:13px;
        margin:12px 0;
        border:1px solid #ddd;
        border-radius:10px;
        background:${item.is_read ? "#f8fafc" : "#ecfdf5"};
      `;

      const title = document.createElement("h3");
      title.textContent = item.title;
      title.style.margin = "0 0 8px";

      const message = document.createElement("p");
      message.textContent = item.message;
      message.style.whiteSpace = "pre-wrap";

      const date = document.createElement("small");
      date.textContent = new Date(item.created_at).toLocaleString();

      card.append(title, message, date);

      if (!item.is_read) {
        const readButton = document.createElement("button");

        readButton.type = "button";
        readButton.textContent = "Mark as Read";
        readButton.style.cssText = `
          display:block;
          margin-top:10px;
          padding:9px 13px;
          background:#087B5B;
          color:white;
          border:0;
          border-radius:6px;
          cursor:pointer;
        `;

        readButton.addEventListener("click", async function () {
          readButton.disabled = true;
          readButton.textContent = "Updating...";

          try {
            const { error: updateError } =
              await supabaseClient
                .from("notifications")
                .update({ is_read: true })
                .eq("id", item.id)
                .eq("user_id", user.id);

            if (updateError) throw updateError;

            await openNotificationsPanel();

          } catch (updateError) {
            console.error("Notification update error:", updateError);
            readButton.disabled = false;
            readButton.textContent = "Try Again";

            alert("Could not update notification: " + updateError.message);
          }
        });

        card.appendChild(readButton);
      } else {
        const readLabel = document.createElement("small");
        readLabel.textContent = "✓ Read";
        readLabel.style.color = "#087B5B";
        card.appendChild(readLabel);
      }

      content.appendChild(card);
    });

  } catch (error) {
    console.error("Notifications error:", error);

    content.innerHTML = "";
    panelMessage(
      content,
      "Could not load notifications: " + error.message,
      true
    );
  }
}

// =====================================
// PROFILE SETTINGS
// =====================================

async function openProfileSettings() {
  const content = createAccountPanel("Profile Settings");

  panelMessage(content, "Loading your profile...");

  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please login again.");
    }

    const { data: profile, error } =
      await supabaseClient
        .from("profiles")
        .select("full_name, phone, email, role, account_status")
        .eq("id", user.id)
        .maybeSingle();

    if (error) throw error;

    if (!profile) {
      throw new Error("Your profile could not be found.");
    }

    content.innerHTML = "";

    const form = document.createElement("form");

    form.innerHTML = `
      <label style="display:block;margin-top:12px;">
        Full Name
        <input id="settingsFullName"
          type="text"
          required
          maxlength="120"
          style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box;">
      </label>

      <label style="display:block;margin-top:12px;">
        Phone Number
        <input id="settingsPhone"
          type="tel"
          maxlength="11"
          style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box;">
      </label>

      <label style="display:block;margin-top:12px;">
        Email Address
        <input id="settingsEmail"
          type="email"
          readonly
          style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box;background:#eee;">
      </label>

      <label style="display:block;margin-top:12px;">
        Account Type
        <input type="text"
          readonly
          style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box;background:#eee;">
      </label>

      <label style="display:block;margin-top:12px;">
        Account Status
        <input type="text"
          readonly
          style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box;background:#eee;">
      </label>

      <button type="submit"
        style="width:100%;padding:13px;margin-top:18px;background:#087B5B;color:white;border:0;border-radius:8px;font-weight:bold;">
        Save Profile Changes
      </button>
    `;

    const inputs = form.querySelectorAll("input");

    inputs[0].value = profile.full_name || "";
    inputs[1].value = profile.phone || "";
    inputs[2].value = user.email || profile.email || "";
    inputs[3].value = profile.role || "";
    inputs[4].value = profile.account_status || "";

    const message = document.createElement("p");

    form.appendChild(message);

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const fullName = inputs[0].value.trim();
      const phone = inputs[1].value.trim();

      if (!fullName) {
        panelMessage(content, "Full Name is required.", true);
        return;
      }

      if (phone && !/^\d{11}$/.test(phone)) {
        panelMessage(
          content,
          "Please enter a valid 11-digit phone number.",
          true
        );
        return;
      }

      const saveButton = form.querySelector('button[type="submit"]');

      saveButton.disabled = true;
      saveButton.textContent = "Saving...";

      message.textContent = "";

      try {
        const { error: saveError } =
          await supabaseClient.rpc("update_my_profile", {
            p_full_name: fullName,
            p_phone: phone || null
          });

        if (saveError) throw saveError;

        message.style.color = "#087B5B";
        message.textContent = "Profile updated successfully!";

        const customerName =
          document.getElementById("customerName");

        if (customerName) {
          customerName.textContent = fullName;
        }

        const agentHeading =
          document.querySelector(".agent-welcome h2");

        if (agentHeading) {
          agentHeading.textContent = "Welcome, " + fullName + "!";
        }

        const adminHeading =
          document.querySelector(".admin-welcome h2");

        if (adminHeading) {
          adminHeading.textContent = "Welcome, " + fullName;
        }

      } catch (saveError) {
        console.error("Profile save error:", saveError);

        message.style.color = "#DC2626";
        message.textContent =
          "Could not save profile: " + saveError.message;

      } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Save Profile Changes";
      }
    });

    content.appendChild(form);

    panelMessage(
      content,
      "Email, Account Type and Account Status are read-only in this settings panel."
    );

  } catch (error) {
    console.error("Profile loading error:", error);

    content.innerHTML = "";
    panelMessage(
      content,
      "Could not load profile: " + error.message,
      true
    );
  }
}

// =====================================
// CUSTOMER NOTIFICATIONS AND PROFILE
// =====================================

document.querySelectorAll(
  '[data-demo="Profile Settings"]'
).forEach(button => {
  button.addEventListener("click", openProfileSettings);
});

// Add a working button to the Customer Notifications card.
document.querySelectorAll(
  "#customerDashboard .dashboard-info-card"
).forEach(card => {
  const heading = card.querySelector("h3");

  if (
    heading &&
    heading.textContent.trim().toLowerCase() === "notifications"
  ) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = "View Notifications";
    button.className = "profile-button";

    button.addEventListener("click", openNotificationsPanel);

    card.appendChild(button);
  }
});


(function () {

  // ==========================================
  // GET HTML ELEMENTS
  // ==========================================

  const customerButton =
    document.getElementById("customerFundWalletButton");

  const agentButton =
    document.getElementById("agentFundWalletButton");

  const fundingForm =
    document.getElementById("customerFundWalletForm");

  const customerDisplay =
    document.getElementById("customerFundingDisplay");

  const agentDisplay =
    document.getElementById("agentFundingDisplay");

  const closeButton =
    document.getElementById("customerCloseFundingButton");

  const submitButton =
    document.getElementById("customerSubmitFundingButton");

  const amountInput =
    document.getElementById("customerFundingAmount");

  const message =
    document.getElementById("customerFundingMessage");


  // ==========================================
  // CHECK HTML ELEMENTS
  // ==========================================

  if (
    !customerButton ||
    !agentButton ||
    !fundingForm ||
    !customerDisplay ||
    !agentDisplay ||
    !closeButton ||
    !submitButton ||
    !amountInput ||
    !message
  ) {
    console.error("Wallet Funding: Required HTML elements missing.");
    return;
  }


  // ==========================================
  // OPEN FUNDING FORM
  // ==========================================

  function showFundingForm(event) {

    const clickedButton = event.currentTarget;

    const displayArea =
      clickedButton.id === "customerFundWalletButton"
        ? customerDisplay
        : agentDisplay;

    displayArea.appendChild(fundingForm);

    fundingForm.style.display = "block";

    message.textContent = "";

    fundingForm.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }


  // ==========================================
  // CLOSE FUNDING FORM
  // ==========================================

  function hideFundingForm() {

    fundingForm.style.display = "none";

    message.textContent = "";
  }


  // ==========================================
  // BUTTON EVENTS
  // ==========================================

  customerButton.addEventListener("click", showFundingForm);

  agentButton.addEventListener("click", showFundingForm);

  closeButton.addEventListener("click", hideFundingForm);

  
  // ==========================================
  // BANK TRANSFER WALLET FUNDING
  // ==========================================

  submitButton.addEventListener("click", async function () {

    const amount = Number(amountInput.value);

    const senderName =
      document.getElementById("customerFundingSenderName")
        ?.value.trim();

    const transferReference =
      document.getElementById("customerFundingTransferReference")
        ?.value.trim();

    if (
      !Number.isSafeInteger(amount) ||
      amount < 100 ||
      amount > 1000000
    ) {
      message.textContent =
        "Enter an amount between ₦100 and ₦1,000,000.";
      return;
    }

    if (!senderName || senderName.length < 3) {
      message.textContent =
        "Please enter the sender account name.";
      return;
    }

    if (!transferReference || transferReference.length < 3) {
      message.textContent =
        "Please enter your bank transfer reference.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting Request...";
    message.textContent = "Please wait...";

    try {

      const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) {
        throw new Error("Please login before funding your wallet.");
      }

      const { error: insertError } =
        await supabaseClient
          .from("wallet_funding_requests")
          .insert({
            user_id: user.id,
            amount: amount,
            bank_name: "OPay",
            sender_name: senderName,
            transfer_reference: transferReference,
            status: "pending"
          });

      if (insertError) throw insertError;

      message.style.color = "#059669";

      message.textContent =
        "Funding request submitted successfully. Your wallet will be credited after admin confirmation.";

      amountInput.value = "";
      document.getElementById("customerFundingSenderName").value = "";
      document.getElementById("customerFundingTransferReference").value = "";

    } catch (error) {

      console.error("Bank Transfer Funding Error:", error);

      message.style.color = "#DC2626";

      if (error.code === "23505") {
        message.textContent =
          "This transfer reference has already been submitted.";
      } else if (
        error.message?.toLowerCase().includes("fetch") ||
        error.message?.toLowerCase().includes("network")
      ) {
        message.textContent =
          "Unable to connect. Please check your internet and try again.";
      } else {
        message.textContent =
          "Unable to submit funding request. Please try again or contact support.";
      }

    } finally {

      submitButton.disabled = false;
      submitButton.textContent = "Submit Funding Request";

    }

  });

  console.log("AL-ILYAS Bank Transfer Funding initialized successfully.");

})();


// =====================================
// AGENT NOTIFICATIONS & PROFILE SETTINGS
// =====================================

document.querySelectorAll('[data-agent-action="Notifications"]')
  .forEach(function (button) {
    button.addEventListener("click", function () {
      openNotificationsPanel();
    });
  });

document.querySelectorAll('[data-agent-action="Profile Settings"]')
  .forEach(function (button) {
    button.addEventListener("click", function () {
      openProfileSettings();
    });
  });

console.log("Agent account panels connected successfully.");


// =====================================
// ADMIN CUSTOMERS MANAGEMENT + SEARCH
// =====================================

async function loadAdminCustomers() {

  const body = document.getElementById("adminCustomersBody");
  const message = document.getElementById("adminCustomersMessage");
  const total = document.getElementById("managementTotalCustomers");
  const search = document.getElementById("adminCustomerSearch");

  if (!body) return;

  body.innerHTML = `
    <tr><td colspan="5">Loading customers...</td></tr>
  `;

  try {

    const { data, error, count } = await supabaseClient
      .from("profiles")
      .select("id, full_name, phone, email, account_status, created_at", {
        count: "exact"
      })
      .eq("role", "customer")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (total) {
      total.textContent = Number(count || 0).toLocaleString();
    }

    const customers = data || [];

    function displayCustomers(list) {

      body.innerHTML = "";

      if (list.length === 0) {
        body.innerHTML = `
          <tr><td colspan="5">No matching customers found.</td></tr>
        `;
        return;
      }

      list.forEach(function(customer) {

        const row = document.createElement("tr");

        const name = document.createElement("td");
        const phone = document.createElement("td");
        const email = document.createElement("td");
        const status = document.createElement("td");
        const action = document.createElement("td");

        name.textContent = customer.full_name || "No name";
        phone.textContent = customer.phone || "-";
        email.textContent = customer.email || "-";
        status.textContent = customer.account_status || "Unknown";
        
const actionButton = document.createElement("button");

const isActive = customer.account_status === "active";

actionButton.textContent = isActive ? "Suspend" : "Activate";

actionButton.style.padding = "7px 12px";
actionButton.style.border = "none";
actionButton.style.borderRadius = "6px";
actionButton.style.cursor = "pointer";
actionButton.style.color = "#ffffff";
actionButton.style.background = isActive ? "#DC2626" : "#087B5B";

actionButton.addEventListener("click", async function () {

  const newStatus = isActive ? "suspended" : "active";

  const confirmed = confirm(
    "Are you sure you want to " +
    (isActive ? "suspend" : "activate") +
    " this customer?"
  );

  if (!confirmed) return;

  actionButton.disabled = true;
  actionButton.textContent = "Processing...";

  try {

    const { error } = await supabaseClient.rpc(
      "admin_set_customer_status",
      {
        p_customer_id: customer.id,
        p_status: newStatus
      }
    );

    if (error) throw error;

    if (message) {
      message.textContent =
        "Customer account updated successfully.";
      message.style.color = "#087B5B";
    }

    await loadAdminCustomers();

  } catch (error) {

    console.error("Customer status update error:", error);

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

    actionButton.disabled = false;
    actionButton.textContent = isActive ? "Suspend" : "Activate";

  }

});

action.appendChild(actionButton);


        row.append(name, phone, email, status, action);
        body.appendChild(row);

      });
    }

    displayCustomers(customers);

    if (search) {

      search.oninput = function() {

        const keyword = search.value.trim().toLowerCase();

        const filteredCustomers = customers.filter(function(customer) {

          return (
            String(customer.full_name || "").toLowerCase().includes(keyword) ||
            String(customer.phone || "").toLowerCase().includes(keyword) ||
            String(customer.email || "").toLowerCase().includes(keyword)
          );

        });

        displayCustomers(filteredCustomers);

      };

    }

    if (message) {
      message.textContent = "Customers loaded successfully.";
      message.style.color = "#087B5B";
    }

    console.log("Customers and search loaded successfully.");

  } catch (error) {

    console.error("Admin customers error:", error);

    body.innerHTML = `
      <tr><td colspan="5">Could not load customers.</td></tr>
    `;

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

  }

}

// =====================================
// ADMIN AGENTS MANAGEMENT + SEARCH
// =====================================

async function loadAdminAgents() {

  const body = document.getElementById("adminAgentsBody");
  const message = document.getElementById("adminAgentsMessage");
  const total = document.getElementById("managementTotalAgents");
  const search = document.getElementById("adminAgentSearch");

  if (!body) return;

  body.innerHTML = `
    <tr><td colspan="5">Loading agents...</td></tr>
  `;

  try {

    const { data, error, count } = await supabaseClient
      .from("profiles")
      .select("id, full_name, phone, email, account_status, created_at", {
        count: "exact"
      })
      .eq("role", "agent")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (total) {
      total.textContent = Number(count || 0).toLocaleString();
    }

    const agents = data || [];

    function displayAgents(list) {

      body.innerHTML = "";

      if (list.length === 0) {
        body.innerHTML = `
          <tr><td colspan="5">No matching agents found.</td></tr>
        `;
        return;
      }

      list.forEach(function(agent) {

        const row = document.createElement("tr");

        const name = document.createElement("td");
        const phone = document.createElement("td");
        const email = document.createElement("td");
        const status = document.createElement("td");
        const action = document.createElement("td");

        name.textContent = agent.full_name || "No name";
        phone.textContent = agent.phone || "-";
        email.textContent = agent.email || "-";
        status.textContent = agent.account_status || "Unknown";

        const actionButton = document.createElement("button");
        const isActive = agent.account_status === "active";

        actionButton.textContent = isActive ? "Suspend" : "Activate";
        actionButton.style.padding = "7px 12px";
        actionButton.style.border = "none";
        actionButton.style.borderRadius = "6px";
        actionButton.style.cursor = "pointer";
        actionButton.style.color = "#ffffff";
        actionButton.style.background = isActive ? "#DC2626" : "#087B5B";

        actionButton.addEventListener("click", async function() {

          const newStatus = isActive ? "suspended" : "active";

          const confirmed = confirm(
            "Are you sure you want to " +
            (isActive ? "suspend" : "activate") +
            " this agent?"
          );

          if (!confirmed) return;

          actionButton.disabled = true;
          actionButton.textContent = "Processing...";

          try {

           const { error } = await supabaseClient.rpc(
  "admin_set_account_status",
  {
    p_account_id: agent.id,
    p_status: newStatus
  }
);

            if (error) throw error;

            if (message) {
              message.textContent = "Agent account updated successfully.";
              message.style.color = "#087B5B";
            }

            await loadAdminAgents();

          } catch (error) {

            console.error("Agent status update error:", error);

            if (message) {
              message.textContent = error.message;
              message.style.color = "#DC2626";
            }

            actionButton.disabled = false;
            actionButton.textContent = isActive ? "Suspend" : "Activate";

          }

        });

        action.appendChild(actionButton);
        row.append(name, phone, email, status, action);
        body.appendChild(row);

      });
    }

    displayAgents(agents);

    if (search) {
      search.oninput = function() {

        const keyword = search.value.trim().toLowerCase();

        const filteredAgents = agents.filter(function(agent) {

          return (
            String(agent.full_name || "").toLowerCase().includes(keyword) ||
            String(agent.phone || "").toLowerCase().includes(keyword) ||
            String(agent.email || "").toLowerCase().includes(keyword)
          );

        });

        displayAgents(filteredAgents);
      };
    }

    if (message) {
      message.textContent = "Agents loaded successfully.";
      message.style.color = "#087B5B";
    }

    console.log("Admin agents management loaded successfully.");

  } catch (error) {

    console.error("Admin agents error:", error);

    body.innerHTML = `
      <tr><td colspan="5">Could not load agents.</td></tr>
    `;

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

  }

}

// =====================================
// ADMIN TRANSACTIONS MANAGEMENT
// SEARCH + SERVICE + STATUS FILTER
// =====================================

async function loadAdminTransactions() {

  const body = document.getElementById("adminTransactionsBody");
  const message = document.getElementById("adminTransactionsMessage");
  const total = document.getElementById("managementTotalTransactions");
  const search = document.getElementById("adminTransactionSearch");
  const serviceFilter = document.getElementById("adminTransactionService");
  const statusFilter = document.getElementById("adminTransactionStatus");

  if (!body) return;

  body.innerHTML = `
    <tr><td colspan="6">Loading transactions...</td></tr>
  `;

  try {

    let transactions = [];
    let from = 0;
    const pageSize = 1000;
    let keepLoading = true;

    while (keepLoading) {

      const { data, error } = await supabaseClient
        .from("service_transactions")
        .select(`
          id,
          service_type,
          customer_phone,
          amount,
          status,
          reference,
          created_at
        `)
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) throw error;

      const records = data || [];

      transactions = transactions.concat(records);

      if (records.length < pageSize) {
        keepLoading = false;
      } else {
        from += pageSize;
      }
    }

    if (total) {
      total.textContent = transactions.length.toLocaleString();
    }

    function displayTransactions(list) {

      body.innerHTML = "";

      if (list.length === 0) {
        body.innerHTML = `
          <tr><td colspan="6">No matching transactions found.</td></tr>
        `;
        return;
      }

      list.forEach(function(transaction) {

        const row = document.createElement("tr");

        const date = document.createElement("td");
        const service = document.createElement("td");
        const phone = document.createElement("td");
        const amount = document.createElement("td");
        const status = document.createElement("td");
        const reference = document.createElement("td");

        date.textContent = transaction.created_at
          ? new Date(transaction.created_at).toLocaleString("en-NG")
          : "-";

        service.textContent = transaction.service_type || "-";

        phone.textContent = transaction.customer_phone || "-";

        amount.textContent = "₦" + Number(
          transaction.amount || 0
        ).toLocaleString("en-NG", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });

        status.textContent = transaction.status || "Unknown";

        reference.textContent = transaction.reference || "-";

        row.append(
          date,
          service,
          phone,
          amount,
          status,
          reference
        );

        body.appendChild(row);

      });
    }

    function filterTransactions() {

      const keyword = search
        ? search.value.trim().toLowerCase()
        : "";

      const selectedService = serviceFilter
        ? serviceFilter.value
        : "";

      const selectedStatus = statusFilter
        ? statusFilter.value
        : "";

      const filtered = transactions.filter(function(transaction) {

        const matchesSearch =
          String(transaction.customer_phone || "")
            .toLowerCase().includes(keyword) ||
          String(transaction.reference || "")
            .toLowerCase().includes(keyword);

        const matchesService =
          !selectedService ||
          transaction.service_type === selectedService;

        const matchesStatus =
          !selectedStatus ||
          transaction.status === selectedStatus;

        return matchesSearch && matchesService && matchesStatus;

      });

      displayTransactions(filtered);
    }

    if (search) {
      search.oninput = filterTransactions;
    }

    if (serviceFilter) {
      serviceFilter.onchange = filterTransactions;
    }

    if (statusFilter) {
      statusFilter.onchange = filterTransactions;
    }

    displayTransactions(transactions);

    if (message) {
      message.textContent = "Transactions loaded successfully.";
      message.style.color = "#087B5B";
    }

    console.log("Admin transactions management loaded successfully.");

  } catch (error) {

    console.error("Admin transactions error:", error);

    body.innerHTML = `
      <tr><td colspan="6">Could not load transactions.</td></tr>
    `;

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

  }
}

// =====================================
// ADMIN WALLET FUNDING REQUESTS
// LOAD + SEARCH + STATUS FILTER
// =====================================

async function loadAdminWalletRequests() {

  const body = document.getElementById("adminFundingRequestsBody");
  const message = document.getElementById("adminFundingMessage");
  const total = document.getElementById("managementTotalFundingRequests");
  const search = document.getElementById("adminFundingSearch");
  const statusFilter = document.getElementById("adminFundingStatus");

  if (!body) return;

  body.innerHTML = `
    <tr><td colspan="7">Loading funding requests...</td></tr>
  `;

  try {

    const { data, error } = await supabaseClient
      .from("wallet_funding_requests")
      .select(`
        id,
        user_id,
        amount,
        bank_name,
        sender_name,
        transfer_reference,
        status,
        admin_note,
        created_at
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const requests = data || [];

    const userIds = [...new Set(
      requests.map(function(request) {
        return request.user_id;
      }).filter(Boolean)
    )];

    let profiles = [];

    if (userIds.length > 0) {

      const { data: profileData, error: profileError } =
        await supabaseClient
          .from("profiles")
          .select("id, full_name, phone, role")
          .in("id", userIds);

      if (profileError) throw profileError;

      profiles = profileData || [];
    }

    const profileMap = {};

    profiles.forEach(function(profile) {
      profileMap[profile.id] = profile;
    });

    if (total) {
      total.textContent = requests.length.toLocaleString();
    }

    function displayFundingRequests(list) {

      body.innerHTML = "";

      if (list.length === 0) {
        body.innerHTML = `
          <tr><td colspan="7">No funding requests found.</td></tr>
        `;
        return;
      }

      list.forEach(function(request) {

        const profile = profileMap[request.user_id] || {};

        const row = document.createElement("tr");

        const date = document.createElement("td");
        const sender = document.createElement("td");
        const amount = document.createElement("td");
        const bank = document.createElement("td");
        const reference = document.createElement("td");
        const status = document.createElement("td");
        const action = document.createElement("td");

        date.textContent = request.created_at
          ? new Date(request.created_at).toLocaleString("en-NG")
          : "-";

        sender.textContent =
          (profile.full_name || request.sender_name || "Unknown") +
          " (" + (profile.role || "user") + ")" +
          " - " + (profile.phone || "-");

        amount.textContent = "₦" + Number(
          request.amount || 0
        ).toLocaleString("en-NG", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });

        bank.textContent = request.bank_name || "-";
        reference.textContent = request.transfer_reference || "-";
        status.textContent = request.status || "Unknown";

        if (request.status === "pending") {

          const approveButton = document.createElement("button");
          const rejectButton = document.createElement("button");

          approveButton.textContent = "Approve";
          rejectButton.textContent = "Reject";

          approveButton.style.cssText =
            "padding:7px 10px;margin:3px;border:0;border-radius:6px;background:#087B5B;color:white;cursor:pointer;";

          rejectButton.style.cssText =
            "padding:7px 10px;margin:3px;border:0;border-radius:6px;background:#DC2626;color:white;cursor:pointer;";

          approveButton.addEventListener("click", async function() {

            const confirmed = confirm(
              "Have you confirmed that this bank transfer was received? Approving will credit ₦" +
              Number(request.amount).toLocaleString("en-NG") +
              " to the user's wallet."
            );

            if (!confirmed) return;

            approveButton.disabled = true;
            rejectButton.disabled = true;
            approveButton.textContent = "Processing...";

            try {

              const { error } = await supabaseClient.rpc(
                "approve_wallet_funding",
                {
                  p_request_id: request.id,
                  p_admin_note: null
                }
              );

              if (error) throw error;

              if (message) {
                message.textContent =
                  "Funding approved and wallet credited successfully.";
                message.style.color = "#087B5B";
              }

              await loadAdminWalletRequests();

            } catch (error) {

              console.error("Funding approval error:", error);

              if (message) {
                message.textContent = error.message;
                message.style.color = "#DC2626";
              }

              approveButton.disabled = false;
              rejectButton.disabled = false;
              approveButton.textContent = "Approve";
            }

          });

          rejectButton.addEventListener("click", async function() {

            const note = prompt(
              "Enter the reason for rejecting this funding request:"
            );

            if (note === null) return;

            if (note.trim().length < 3) {
              alert("Please enter a rejection reason of at least 3 characters.");
              return;
            }

            const confirmed = confirm(
              "Are you sure you want to reject this funding request?"
            );

            if (!confirmed) return;

            approveButton.disabled = true;
            rejectButton.disabled = true;
            rejectButton.textContent = "Processing...";

            try {

              const { error } = await supabaseClient.rpc(
                "reject_wallet_funding",
                {
                  p_request_id: request.id,
                  p_admin_note: note.trim()
                }
              );

              if (error) throw error;

              if (message) {
                message.textContent =
                  "Funding request rejected successfully.";
                message.style.color = "#087B5B";
              }

              await loadAdminWalletRequests();

            } catch (error) {

              console.error("Funding rejection error:", error);

              if (message) {
                message.textContent = error.message;
                message.style.color = "#DC2626";
              }

              approveButton.disabled = false;
              rejectButton.disabled = false;
              rejectButton.textContent = "Reject";
            }

          });

          action.append(approveButton, rejectButton);

        } else {

          action.textContent = request.admin_note || "-";

        }

        row.append(
          date,
          sender,
          amount,
          bank,
          reference,
          status,
          action
        );

        body.appendChild(row);

      });

    }

    function filterFundingRequests() {

      const keyword = search
        ? search.value.trim().toLowerCase()
        : "";

      const selectedStatus = statusFilter
        ? statusFilter.value
        : "";

      const filtered = requests.filter(function(request) {

        const profile = profileMap[request.user_id] || {};

        const matchesSearch =
          String(request.sender_name || "").toLowerCase().includes(keyword) ||
          String(request.transfer_reference || "").toLowerCase().includes(keyword) ||
          String(profile.full_name || "").toLowerCase().includes(keyword) ||
          String(profile.phone || "").toLowerCase().includes(keyword);

        const matchesStatus =
          !selectedStatus || request.status === selectedStatus;

        return matchesSearch && matchesStatus;

      });

      displayFundingRequests(filtered);
    }

    if (search) search.oninput = filterFundingRequests;
    if (statusFilter) statusFilter.onchange = filterFundingRequests;

    displayFundingRequests(requests);

    if (message) {
      message.textContent = "Funding requests loaded successfully.";
      message.style.color = "#087B5B";
    }

    console.log("Admin wallet funding requests loaded successfully.");

  } catch (error) {

    console.error("Admin wallet requests error:", error);

    body.innerHTML = `
      <tr><td colspan="7">Could not load funding requests.</td></tr>
    `;

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

  }
}

// =====================================
// ADMIN DATA PRICING MANAGEMENT
// LOAD + SEARCH + FILTER + UPDATE
// =====================================

async function loadAdminDataPricing() {

  const body = document.getElementById("adminDataPricingBody");
  const message = document.getElementById("adminDataPricingMessage");
  const total = document.getElementById("managementTotalDataPlans");
  const search = document.getElementById("adminDataPlanSearch");
  const networkFilter = document.getElementById("adminDataNetworkFilter");
  const statusFilter = document.getElementById("adminDataStatusFilter");

  if (!body) return;

  body.innerHTML = `
    <tr><td colspan="7">Loading data plans...</td></tr>
  `;

  try {

    const { data, error } = await supabaseClient
      .from("data_plans")
      .select(`
        id,
        network,
        plan_name,
        data_size,
        provider_cost,
        agent_price,
        customer_price,
        is_active
      `)
      .order("network", { ascending: true })
      .order("plan_name", { ascending: true });

    if (error) throw error;

    const plans = data || [];

    if (total) {
      total.textContent = plans.length.toLocaleString();
    }

    function displayPlans(list) {

      body.innerHTML = "";

      if (list.length === 0) {
        body.innerHTML = `
          <tr><td colspan="7">No matching data plans found.</td></tr>
        `;
        return;
      }

      list.forEach(function(plan) {

        const row = document.createElement("tr");

        const network = document.createElement("td");
        const name = document.createElement("td");
        const providerCost = document.createElement("td");
        const agentPriceCell = document.createElement("td");
        const customerPriceCell = document.createElement("td");
        const status = document.createElement("td");
        const action = document.createElement("td");

        network.textContent = plan.network || "-";

        name.textContent =
          (plan.plan_name || "-") +
          (plan.data_size ? " (" + plan.data_size + ")" : "");

        providerCost.textContent =
          "₦" + Number(plan.provider_cost).toLocaleString("en-NG", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          });

        const agentInput = document.createElement("input");
        agentInput.type = "number";
        agentInput.min = "0.01";
        agentInput.step = "0.01";
        agentInput.value = Number(plan.agent_price);
        agentInput.style.cssText =
          "width:105px;padding:8px;border:1px solid #ccc;border-radius:6px;";

        const customerInput = document.createElement("input");
        customerInput.type = "number";
        customerInput.min = "0.01";
        customerInput.step = "0.01";
        customerInput.value = Number(plan.customer_price);
        customerInput.style.cssText =
          "width:105px;padding:8px;border:1px solid #ccc;border-radius:6px;";

        agentPriceCell.appendChild(agentInput);
        customerPriceCell.appendChild(customerInput);

        status.textContent = plan.is_active ? "Active" : "Inactive";

        const saveButton = document.createElement("button");
        saveButton.textContent = "Save";
        saveButton.style.cssText =
          "padding:8px 13px;border:0;border-radius:6px;background:#087B5B;color:white;cursor:pointer;";

        saveButton.addEventListener("click", async function() {

          const newAgentPrice = Number(agentInput.value);
          const newCustomerPrice = Number(customerInput.value);

          if (
            !Number.isFinite(newAgentPrice) ||
            !Number.isFinite(newCustomerPrice) ||
            newAgentPrice <= 0 ||
            newCustomerPrice <= 0
          ) {
            if (message) {
              message.textContent = "Please enter valid prices greater than zero.";
              message.style.color = "#DC2626";
            }
            return;
          }

          const confirmed = confirm(
            "Save new prices for " + plan.network + " - " +
            plan.plan_name + "?\n\nAgent Price: ₦" +
            newAgentPrice + "\nCustomer Price: ₦" +
            newCustomerPrice
          );

          if (!confirmed) return;

          saveButton.disabled = true;
          saveButton.textContent = "Saving...";

          try {

            const { error } = await supabaseClient
              .from("data_plans")
              .update({
                agent_price: newAgentPrice,
                customer_price: newCustomerPrice
              })
              .eq("id", plan.id);

            if (error) throw error;

            if (message) {
              message.textContent =
                "Data plan prices updated successfully.";
              message.style.color = "#087B5B";
            }

            await loadAdminDataPricing();

          } catch (error) {

            console.error("Data pricing update error:", error);

            if (message) {
              message.textContent = error.message;
              message.style.color = "#DC2626";
            }

            saveButton.disabled = false;
            saveButton.textContent = "Save";

          }

        });

        action.appendChild(saveButton);

        row.append(
          network,
          name,
          providerCost,
          agentPriceCell,
          customerPriceCell,
          status,
          action
        );

        body.appendChild(row);

      });

    }

    function filterPlans() {

      const keyword = search
        ? search.value.trim().toLowerCase()
        : "";

      const selectedNetwork = networkFilter
        ? networkFilter.value
        : "";

      const selectedStatus = statusFilter
        ? statusFilter.value
        : "";

      const filtered = plans.filter(function(plan) {

        const matchesSearch =
          String(plan.network || "").toLowerCase().includes(keyword) ||
          String(plan.plan_name || "").toLowerCase().includes(keyword) ||
          String(plan.data_size || "").toLowerCase().includes(keyword);

        const matchesNetwork =
          !selectedNetwork || plan.network === selectedNetwork;

        const matchesStatus =
          !selectedStatus ||
          String(plan.is_active) === selectedStatus;

        return matchesSearch && matchesNetwork && matchesStatus;

      });

      displayPlans(filtered);

    }

    if (search) search.oninput = filterPlans;
    if (networkFilter) networkFilter.onchange = filterPlans;
    if (statusFilter) statusFilter.onchange = filterPlans;

    displayPlans(plans);

    if (message) {
      message.textContent = "Data plans loaded successfully.";
      message.style.color = "#087B5B";
    }

    console.log("Admin data pricing loaded successfully.");

  } catch (error) {

    console.error("Admin data pricing error:", error);

    body.innerHTML = `
      <tr><td colspan="7">Could not load data plans.</td></tr>
    `;

    if (message) {
      message.textContent = error.message;
      message.style.color = "#DC2626";
    }

  }
}


// =============================================
// ADMIN BUSINESS REPORTS
// REAL SUPABASE DATA
// =============================================
// Stores the latest generated report for CSV export
let adminReportExportRows = [];

async function generateAdminBusinessReport() {

  const button = document.getElementById(
    "generateAdminReportButton"
  );

  const message = document.getElementById(
    "adminReportsMessage"
  );

  const body = document.getElementById(
    "adminReportsBody"
  );

  const totalTransactions = document.getElementById(
    "reportTotalTransactions"
  );

  const totalSales = document.getElementById(
    "reportTotalSales"
  );

  const totalProfit = document.getElementById(
    "reportTotalProfit"
  );

  const successfulCount = document.getElementById(
    "reportSuccessfulCount"
  );

  const pendingCount = document.getElementById(
    "reportPendingCount"
  );

  const failedCount = document.getElementById(
    "reportFailedCount"
  );

  if (!body || !message) return;

  const startDate = document.getElementById(
    "reportStartDate"
  )?.value;

  const endDate = document.getElementById(
    "reportEndDate"
  )?.value;

  const service = document.getElementById(
    "reportServiceFilter"
  )?.value || "";

  const statusFilter = document.getElementById(
    "reportStatusFilter"
  )?.value || "";

  if (startDate && endDate && startDate > endDate) {
    message.style.color = "#dc2626";
    message.textContent =
      "Start date cannot be later than end date.";
    return;
  }

  const formatNaira = function (amount) {
    return "₦" + Number(amount || 0).toLocaleString(
      "en-NG",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    );
  };

  const escapeHTML = function (value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      function (character) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[character];
      }
    );
  };

  try {

    if (button) {
      button.disabled = true;
      button.textContent = "Generating Report...";
    }

    message.style.color = "#087B5B";
    message.textContent =
      "Loading actual business records from database...";

    let allTransactions = [];
    let page = 0;
    const pageSize = 1000;

    let finished = false;

    while (!finished) {

      let query = supabaseClient
        .from("service_transactions")
        .select(`
          id,
          service_type,
          customer_phone,
          amount,
          status,
          reference,
          created_at,
          company_gross_margin
        `)
        .order("created_at", {
          ascending: false
        });

      if (startDate) {
        const start = new Date(
          startDate + "T00:00:00"
        );

        query = query.gte(
          "created_at",
          start.toISOString()
        );
      }

      if (endDate) {
        const end = new Date(
          endDate + "T00:00:00"
        );

        end.setDate(end.getDate() + 1);

        query = query.lt(
          "created_at",
          end.toISOString()
        );
      }

      if (service) {
        query = query.eq("service_type", service);
      }

      if (statusFilter) {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query.range(
        page * pageSize,
        (page * pageSize) + pageSize - 1
      );

      if (error) throw error;

      const records = data || [];

      allTransactions = allTransactions.concat(records);

      if (records.length < pageSize) {
        finished = true;
      } else {
        page++;
      }
    }
    
adminReportExportRows = allTransactions;

const exportButton = document.getElementById(
  "exportAdminReportButton"
);

if (exportButton) {
  exportButton.disabled = allTransactions.length === 0;
}

const pdfButton = document.getElementById(
  "printAdminReportButton"
);

if (pdfButton) {
  pdfButton.disabled = allTransactions.length === 0;
}
    
    let successful = 0;
    let pending = 0;
    let failed = 0;
    let sales = 0;
    let profit = 0;

    allTransactions.forEach(function (transaction) {

      const transactionStatus =
        String(transaction.status || "").toLowerCase();

      if (transactionStatus === "successful") {

        successful++;

        sales += Number(transaction.amount || 0);

        profit += Number(
          transaction.company_gross_margin || 0
        );

      } else if (transactionStatus === "pending") {

        pending++;

      } else if (transactionStatus === "failed") {

        failed++;
      }

    });

    if (totalTransactions) {
      totalTransactions.textContent =
        allTransactions.length.toLocaleString("en-NG");
    }

    if (totalSales) {
      totalSales.textContent = formatNaira(sales);
    }

    if (totalProfit) {
      totalProfit.textContent = formatNaira(profit);
    }

    if (successfulCount) {
      successfulCount.textContent = successful;
    }

    if (pendingCount) {
      pendingCount.textContent = pending;
    }

    if (failedCount) {
      failedCount.textContent = failed;
    }

    if (allTransactions.length === 0) {

      body.innerHTML = `
        <tr>
          <td colspan="7">
            No transactions found for the selected filters.
          </td>
        </tr>
      `;

    } else {

      body.innerHTML = allTransactions.map(
        function (transaction) {

          const date = transaction.created_at
            ? new Date(transaction.created_at)
                .toLocaleString("en-NG")
            : "-";

          return `
            <tr>
              <td>${escapeHTML(date)}</td>
              <td>${escapeHTML(transaction.service_type)}</td>
              <td>${escapeHTML(transaction.customer_phone)}</td>
              <td>${formatNaira(transaction.amount)}</td>
              <td>${formatNaira(transaction.company_gross_margin)}</td>
              <td>${escapeHTML(transaction.status)}</td>
              <td>${escapeHTML(transaction.reference)}</td>
            </tr>
          `;

        }
      ).join("");

    }

    message.style.color = "#087B5B";

    message.textContent =
      "Report generated successfully. " +
      allTransactions.length.toLocaleString("en-NG") +
      " transaction records loaded.";

  } catch (error) {

    console.error(
      "ADMIN REPORT ERROR:",
      error
    );

    message.style.color = "#dc2626";

    message.textContent =
      "Unable to generate report: " +
      (error.message || "Unknown error");

  } finally {

    if (button) {
      button.disabled = false;
      button.textContent = "Generate Report";
    }

  }

}


// =============================================
// REPORT BUTTON EVENT
// =============================================

const generateReportButton = document.getElementById(
  "generateAdminReportButton"
);

if (generateReportButton) {

  generateReportButton.addEventListener(
    "click",
    generateAdminBusinessReport
  );

}


// =============================================
// ADMIN REPORT EXPORT - ANDROID / ACODE SAFE
// =============================================

const exportAdminReportButton = document.getElementById(
  "exportAdminReportButton"
);

if (exportAdminReportButton) {

  exportAdminReportButton.addEventListener("click", function () {

    if (
      typeof adminReportExportRows === "undefined" ||
      !adminReportExportRows.length
    ) {
      alert("Please generate a report before exporting.");
      return;
    }

    const headers = [
      "Date",
      "Service",
      "Phone",
      "Amount",
      "Business Profit",
      "Status",
      "Reference"
    ];

    function csvSafe(value) {

      let text = String(value ?? "");

      if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return '"' + text.replace(/"/g, '""') + '"';
    }

    const rows = adminReportExportRows.map(function (item) {

      return [
        item.created_at
          ? new Date(item.created_at).toLocaleString("en-NG")
          : "",
        item.service_type,
        item.customer_phone,
        Number(item.amount || 0).toFixed(2),
        Number(item.company_gross_margin || 0).toFixed(2),
        item.status,
        item.reference
      ].map(csvSafe).join(",");

    });

    const csvContent =
      "\uFEFF" +
      headers.map(csvSafe).join(",") +
      "\n" +
      rows.join("\n");

    let panel = document.getElementById(
      "adminCsvExportPanel"
    );

    if (!panel) {

      panel = document.createElement("div");

      panel.id = "adminCsvExportPanel";

      panel.style.cssText =
        "margin:15px 0;padding:15px;" +
        "border:1px solid #10B981;border-radius:10px;";

      exportAdminReportButton.insertAdjacentElement(
        "afterend",
        panel
      );
    }

    panel.innerHTML = `
      <h3>CSV Report Ready</h3>

      <p>
        Your report is ready. Copy the content below
        and save it as a .csv file in Acode.
      </p>

      <textarea
        id="adminCsvContent"
        readonly
        rows="10"
        style="width:100%;padding:10px;box-sizing:border-box;"
      ></textarea>

      <button type="button" id="adminCsvSelectButton"
        style="width:100%;padding:12px;margin-top:10px;">
        Select All CSV Content
      </button>

      <p id="adminCsvCopyMessage">
        Tap Select All, then choose Copy from your phone menu.
      </p>
    `;

    document.getElementById(
      "adminCsvContent"
    ).value = csvContent;

    document.getElementById(
      "adminCsvSelectButton"
    ).addEventListener("click", function () {

      const textarea = document.getElementById(
        "adminCsvContent"
      );

      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(
        0,
        textarea.value.length
      );

      document.getElementById(
        "adminCsvCopyMessage"
      ).textContent =
        "All selected. Choose Copy from the Android menu.";

    });

    panel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  });

}

// =============================================
// ADMIN BUSINESS REPORT - PDF PRINT
// ANDROID SAFE VERSION
// =============================================

const printAdminReportButton = document.getElementById(
  "printAdminReportButton"
);

if (printAdminReportButton) {

  printAdminReportButton.addEventListener("click", function () {

    if (!adminReportExportRows.length) {
      alert("Please generate a report first.");
      return;
    }

    const rows = adminReportExportRows.map(function (item) {

      return `
        <tr>
          <td>${item.created_at ? new Date(item.created_at).toLocaleString("en-NG") : "-"}</td>
          <td>${item.service_type || "-"}</td>
          <td>${item.customer_phone || "-"}</td>
          <td>₦${Number(item.amount || 0).toLocaleString("en-NG")}</td>
          <td>₦${Number(item.company_gross_margin || 0).toLocaleString("en-NG")}</td>
          <td>${item.status || "-"}</td>
          <td>${item.reference || "-"}</td>
        </tr>
      `;

    }).join("");

    const reportWindow = window.open("", "_blank");

    if (!reportWindow) {
      alert("Please allow pop-ups to prepare your PDF report.");
      return;
    }

    reportWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>AL-ILYAS BUSINESS REPORT</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 20px;
            color: #071B3A;
          }

          h1, h2 {
            text-align: center;
          }

          .summary {
            margin: 20px 0;
            padding: 15px;
            border: 1px solid #ccc;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 7px;
            text-align: left;
          }

          th {
            background: #071B3A;
            color: white;
          }

          @media print {
            body {
              padding: 5px;
            }

            button {
              display: none;
            }
          }
        </style>
      </head>

      <body>

        <h1>AL-ILYAS DIGITAL SERVICES</h1>
        <h2>BUSINESS TRANSACTION REPORT</h2>

        <p>Generated: ${new Date().toLocaleString("en-NG")}</p>

        <div class="summary">
          <h3>REPORT SUMMARY</h3>

          <p>Total Transactions: ${adminReportExportRows.length}</p>

          <p>Successful Sales: ${document.getElementById("reportTotalSales").textContent}</p>

          <p>Business Profit: ${document.getElementById("reportTotalProfit").textContent}</p>

          <p>Successful: ${document.getElementById("reportSuccessfulCount").textContent}</p>

          <p>Pending: ${document.getElementById("reportPendingCount").textContent}</p>

          <p>Failed: ${document.getElementById("reportFailedCount").textContent}</p>
        </div>

        <h3>TRANSACTION DETAILS</h3>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Service</th>
              <th>Phone</th>
              <th>Amount</th>
              <th>Profit</th>
              <th>Status</th>
              <th>Reference</th>
            </tr>
          </thead>

          <tbody>
            ${rows}
          </tbody>
        </table>

        <br>

        <p>AL-ILYAS DIGITAL SERVICES - Official Business Report</p>

        <button onclick="window.print()">
          Print / Save as PDF
        </button>

      </body>
      </html>
    `);

    reportWindow.document.close();

  });

}


// =====================================
// LOAD ADMIN NOTIFICATION USERS
// =====================================

async function loadAdminNotificationUsers() {

  const targetSelect = document.getElementById(
    "adminNotificationTarget"
  );

  const userWrapper = document.getElementById(
    "adminNotificationUserWrapper"
  );

  const userSelect = document.getElementById(
    "adminNotificationUser"
  );

  const message = document.getElementById(
    "adminNotificationFormMessage"
  );

  if (!targetSelect || !userWrapper || !userSelect) return;

  const sendButton = document.getElementById(
  "adminSendNotificationButton"
);

if (sendButton) {
  sendButton.onclick = sendAdminNotification;
}

  // Show user selection only when sending to one person
  function updateUserVisibility() {
    userWrapper.style.display =
      targetSelect.value === "user" ? "block" : "none";
  }

  targetSelect.onchange = updateUserVisibility;
  updateUserVisibility();

  userSelect.innerHTML =
    '<option value="">Loading users...</option>';

  try {

    const { data: users, error } =
      await supabaseClient
        .from("profiles")
        .select("id, full_name, phone, role")
        .eq("account_status", "active")
        .in("role", ["customer", "agent"])
        .order("full_name", { ascending: true });

    if (error) throw error;

    userSelect.innerHTML =
      '<option value="">Select a customer or agent</option>';

    if (!users || users.length === 0) {

      userSelect.innerHTML =
        '<option value="">No active users found</option>';

      return;
    }

    users.forEach(function(user) {

      const option = document.createElement("option");

      option.value = user.id;

      option.textContent =
        user.full_name +
        " - " +
        user.phone +
        " (" +
        user.role +
        ")";

      userSelect.appendChild(option);

    });

  } catch (error) {

    console.error(
      "Admin notification users error:",
      error
    );

    userSelect.innerHTML =
      '<option value="">Could not load users</option>';

    if (message) {
      message.textContent =
        "Could not load users: " + error.message;
    }
  }
}

// =====================================
// SEND ADMIN NOTIFICATION
// =====================================

async function sendAdminNotification() {

  const target = document.getElementById(
    "adminNotificationTarget"
  ).value;

  const userId = document.getElementById(
    "adminNotificationUser"
  ).value;

  const title = document.getElementById(
    "adminNotificationTitle"
  ).value.trim();

  const message = document.getElementById(
    "adminNotificationMessage"
  ).value.trim();

  const status = document.getElementById(
    "adminNotificationFormMessage"
  );

  const button = document.getElementById(
    "adminSendNotificationButton"
  );

  if (!title || !message) {
    status.textContent = "Please enter notification title and message.";
    return;
  }

  if (target === "user" && !userId) {
    status.textContent = "Please select a customer or agent.";
    return;
  }

  if (!confirm("Are you sure you want to send this notification?")) {
    return;
  }

  button.disabled = true;
  button.textContent = "Sending...";

  try {

    const { data, error } = await supabaseClient.rpc(
      "admin_send_notification",
      {
        p_target_type: target,
        p_user_id: target === "user" ? userId : null,
        p_title: title,
        p_message: message
      }
    );

    if (error) throw error;

    status.textContent =
      "Notification sent successfully to " + data + " user(s).";

    document.getElementById(
      "adminNotificationTitle"
    ).value = "";

    document.getElementById(
      "adminNotificationMessage"
    ).value = "";

    document.getElementById(
      "adminNotificationUser"
    ).value = "";

  } catch (error) {

    console.error("Send notification error:", error);

    status.textContent =
      "Could not send notification: " + error.message;

  } finally {

    button.disabled = false;
    button.textContent = "Send Notification";

  }
}

// =====================================
// LOAD ADMIN NOTIFICATION HISTORY
// =====================================

async function loadAdminNotificationHistory() {

  const history = document.getElementById(
    "adminNotificationHistory"
  );

  const refreshButton = document.getElementById(
    "adminRefreshNotificationsButton"
  );

  if (!history) return;

  history.innerHTML = "<p>Loading notification history...</p>";

  if (refreshButton) {
    refreshButton.onclick = loadAdminNotificationHistory;
  }

  try {

    const { data, error } = await supabaseClient.rpc(
      "admin_list_notification_history",
      {
        p_limit: 100,
        p_offset: 0
      }
    );

    if (error) throw error;

    history.innerHTML = "";

    if (!data || data.length === 0) {
      history.innerHTML =
        "<p>No notification history found yet.</p>";
      return;
    }

    data.forEach(function(item) {

      const card = document.createElement("div");

      card.style.cssText = `
        padding:15px;
        margin-bottom:12px;
        border:1px solid #ddd;
        border-radius:10px;
        background:#ffffff;
      `;

      const title = document.createElement("h3");
      title.textContent = item.title;
      title.style.margin = "0 0 8px";

      const message = document.createElement("p");
      message.textContent = item.message;
      message.style.whiteSpace = "pre-wrap";

      const recipient = document.createElement("p");
      recipient.textContent =
        "Recipient: " +
        (item.recipient_name || "Unknown") +
        " (" + (item.recipient_role || "Unknown") + ")";

      const phone = document.createElement("p");
      phone.textContent =
        "Phone: " + (item.recipient_phone || "Unavailable");

      const status = document.createElement("p");
      status.textContent = item.is_read
        ? "✓ Read"
        : "● Unread";

      status.style.color = item.is_read
        ? "#087B5B"
        : "#B45309";

      const date = document.createElement("small");
      date.textContent =
        "Sent: " +
        new Date(item.created_at).toLocaleString();

      card.append(
        title,
        message,
        recipient,
        phone,
        status,
        date
      );

      history.appendChild(card);

    });

  } catch (error) {

    console.error(
      "Admin notification history error:",
      error
    );

    history.innerHTML = "";

    const errorText = document.createElement("p");
    errorText.textContent =
      "Could not load notification history: " +
      error.message;

    errorText.style.color = "#dc2626";

    history.appendChild(errorText);

  }
}

// =====================================
// ADMIN BUSINESS SETTINGS
// LOAD AND SAVE FROM SUPABASE
// =====================================

async function loadAdminBusinessSettings() {
  const message = document.getElementById(
    "businessSettingsMessage"
  );

  const nameInput = document.getElementById(
    "businessSettingName"
  );

  const whatsappInput = document.getElementById(
    "businessSettingWhatsApp"
  );

  const emailInput = document.getElementById(
    "businessSettingEmail"
  );

  const addressInput = document.getElementById(
    "businessSettingAddress"
  );

  if (!nameInput || !whatsappInput) return;

  if (message) {
    message.textContent = "Loading business settings...";
    message.style.color = "#64748b";
  }

  try {
    const { data, error } = await supabaseClient.rpc(
      "admin_get_business_settings"
    );

    if (error) throw error;

    if (!data || data.length === 0) {
      throw new Error("Business settings were not found.");
    }

    const settings = data[0];

    nameInput.value = settings.business_name || "";
    whatsappInput.value = settings.whatsapp_number || "";

    if (emailInput) {
      emailInput.value = settings.support_email || "";
    }

    if (addressInput) {
      addressInput.value = settings.business_address || "";
    }

    if (message) {
      message.textContent = "Business settings loaded successfully.";
      message.style.color = "#087B5B";
    }

  } catch (error) {
    console.error("Load business settings error:", error);

    if (message) {
      message.textContent =
        "Could not load settings: " + error.message;
      message.style.color = "#dc2626";
    }
  }
}


// =====================================
// SAVE BUSINESS SETTINGS
// =====================================

async function saveAdminBusinessSettings() {
  const button = document.getElementById(
    "saveBusinessSettingsButton"
  );

  const message = document.getElementById(
    "businessSettingsMessage"
  );

  const nameInput = document.getElementById(
    "businessSettingName"
  );

  const whatsappInput = document.getElementById(
    "businessSettingWhatsApp"
  );

  const emailInput = document.getElementById(
    "businessSettingEmail"
  );

  const addressInput = document.getElementById(
    "businessSettingAddress"
  );

  if (
    !button ||
    !nameInput ||
    !whatsappInput ||
    !emailInput ||
    !addressInput
  ) {
    return;
  }

  const businessName = nameInput.value.trim();
  const whatsapp = whatsappInput.value.trim();
  const email = emailInput.value.trim();
  const address = addressInput.value.trim();

  if (!businessName || !whatsapp) {
    if (message) {
      message.textContent =
        "Business name and WhatsApp number are required.";
      message.style.color = "#dc2626";
    }
    return;
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (message) {
      message.textContent = "Please enter a valid support email.";
      message.style.color = "#dc2626";
    }
    return;
  }

  if (!confirm("Are you sure you want to save these business settings?")) {
    return;
  }

  button.disabled = true;
  button.textContent = "Saving...";

  if (message) {
    message.textContent = "Saving business settings...";
    message.style.color = "#64748b";
  }

  try {
    const { error } = await supabaseClient.rpc(
      "admin_save_business_settings",
      {
        p_business_name: businessName,
        p_whatsapp_number: whatsapp,
        p_support_email: email || null,
        p_business_address: address || null
      }
    );

   if (error) throw error;

// UPDATE WEBSITE NAME IMMEDIATELY
updateBusinessNameOnWebsite(businessName);

if (message) {
  message.textContent =
    "Business settings saved successfully.";
  message.style.color = "#087B5B";
}

  } catch (error) {
    console.error("Save business settings error:", error);

    if (message) {
      message.textContent =
        "Could not save settings: " + error.message;
      message.style.color = "#dc2626";
    }

  } finally {
    button.disabled = false;
    button.textContent = "Save Business Settings";
  }
}


// =====================================
// BUSINESS SETTINGS BUTTON
// =====================================

document.addEventListener("DOMContentLoaded", function () {
  const saveButton = document.getElementById(
    "saveBusinessSettingsButton"
  );

  if (saveButton) {
    saveButton.addEventListener(
      "click",
      saveAdminBusinessSettings
    );
  }
});

// =====================================
// UPDATE WEBSITE BUSINESS NAME
// HEADER AND FOOTER
// =====================================

function updateBusinessNameOnWebsite(name) {
  if (!name) return;

  const headerName = document.getElementById("headerBusinessName");
  const footerName = document.getElementById("footerBusinessName");

  const headerSuffix = document.getElementById("headerBusinessSuffix");
  const footerSuffix = document.getElementById("footerBusinessSuffix");

  if (headerName) headerName.textContent = name;
  if (footerName) footerName.textContent = name;

  if (headerSuffix) headerSuffix.textContent = "";
  if (footerSuffix) footerSuffix.textContent = "";

  document.title = name;
}

// =====================================
// LOAD PUBLIC BUSINESS SETTINGS
// =====================================

async function loadPublicBusinessSettings() {
  try {
    const { data, error } = await supabaseClient.rpc(
      "get_public_business_settings"
    );

    if (error) throw error;

    if (data && data.length > 0) {
      updateBusinessNameOnWebsite(data[0].business_name);
    }

  } catch (error) {
    console.error(
      "Could not load public business settings:",
      error.message
    );
  }
}

// LOAD WHEN WEBSITE OPENS
document.addEventListener("DOMContentLoaded", function () {
  loadPublicBusinessSettings();
});

// =====================================
// ADMIN CHANGE PASSWORD
// =====================================

async function changeAdminPassword() {

  const newPassword = document.getElementById(
    "adminNewPassword"
  );

  const confirmPassword = document.getElementById(
    "adminConfirmPassword"
  );

  const button = document.getElementById(
    "adminChangePasswordButton"
  );

  const message = document.getElementById(
    "adminSecurityMessage"
  );

  if (!newPassword || !confirmPassword || !button || !message) {
    return;
  }

  const password = newPassword.value;
  const confirmation = confirmPassword.value;

  if (password.length < 8) {
    message.textContent =
      "Password must contain at least 8 characters.";
    message.style.color = "#dc2626";
    return;
  }

  if (password !== confirmation) {
    message.textContent = "Passwords do not match.";
    message.style.color = "#dc2626";
    return;
  }

  if (!confirm("Are you sure you want to change your password?")) {
    return;
  }

  button.disabled = true;
  button.textContent = "Updating...";

  try {

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    if (!sessionData.session) {
      throw new Error("Your session has expired. Please login again.");
    }

const { data: adminProfile, error: profileError } =
  await supabaseClient
    .from("profiles")
    .select("role, account_status")
    .eq("id", sessionData.session.user.id)
    .maybeSingle();

if (profileError) throw profileError;

if (
  !adminProfile ||
  adminProfile.role !== "admin" ||
  adminProfile.account_status !== "active"
) {
  throw new Error("Only an active administrator can change this password.");
}
    
    const { error } = await supabaseClient.auth.updateUser({
      password: password
    });

    if (error) throw error;

    message.textContent = "Password changed successfully.";
    message.style.color = "#087B5B";

    newPassword.value = "";
    confirmPassword.value = "";

  } catch (error) {

    console.error("Admin password update error:", error);

    message.textContent =
      error.message || "Could not change password.";

    message.style.color = "#dc2626";

  } finally {

    button.disabled = false;
    button.textContent = "Change Password";
  }
}


// ATTACH CHANGE PASSWORD BUTTON

document.addEventListener("DOMContentLoaded", function () {

  const button = document.getElementById(
    "adminChangePasswordButton"
  );

  if (button) {
    button.addEventListener(
      "click",
      changeAdminPassword
    );
  }

});

// =====================================
// LOAD ADMIN PROFILE
// =====================================

async function loadAdminProfile() {

  const nameField =
    document.getElementById("adminProfileName");

  const phoneField =
    document.getElementById("adminProfilePhone");

  const emailField =
    document.getElementById("adminProfileEmail");

  const roleField =
    document.getElementById("adminProfileRole");

  const message =
    document.getElementById("adminProfileMessage");

  try {

    if (message) {
      message.textContent = "Loading profile...";
    }

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) throw sessionError;

    const user = sessionData.session?.user;

    if (!user) {
      throw new Error("Please login again.");
    }

    const { data: profile, error } =
      await supabaseClient
        .from("profiles")
        .select("full_name, phone, role, account_status")
        .eq("id", user.id)
        .maybeSingle();

    if (error) throw error;

    if (
      !profile ||
      profile.role !== "admin" ||
      profile.account_status !== "active"
    ) {
      throw new Error("Unauthorized admin account.");
    }

    if (nameField) {
      nameField.textContent = profile.full_name || "Not provided";
    }

    if (phoneField) {
      phoneField.textContent = profile.phone || "Not provided";
    }

    if (emailField) {
      emailField.textContent = user.email || "Not provided";
    }

    if (roleField) {
      roleField.textContent = "Administrator";
    }

    if (message) {
      message.textContent = "Profile loaded successfully.";
      message.style.color = "#087B5B";
    }

  } catch (error) {

    console.error("Admin profile error:", error);

    if (message) {
      message.textContent =
        error.message || "Could not load admin profile.";

      message.style.color = "#DC2626";
    }
  }
}

// =====================================
// CUSTOMER TRANSACTION HISTORY
// DATA + AIRTIME + WALLET
// =====================================

async function loadCustomerTransactionHistory(userId) {

  const body = document.getElementById(
    "customerTransactionsBody"
  );

  const message = document.getElementById(
    "customerTransactionsMessage"
  );

  if (!body || !userId) return;

  body.innerHTML = `
    <tr><td colspan="6">Loading your transactions...</td></tr>
  `;

  if (message) {
    message.textContent = "Loading transaction history...";
  }

  try {

    const [
      serviceResult,
      ledgerResult,
      fundingResult
    ] = await Promise.all([

      supabaseClient
        .from("service_transactions")
        .select(`
          id,
          service_type,
          customer_phone,
          amount,
          status,
          reference,
          created_at,
          network_snapshot,
          plan_name_snapshot
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(500),

      supabaseClient
        .from("wallet_ledger")
        .select(`
          id,
          entry_type,
          amount,
          status,
          reference,
          description,
          created_at
        `)
        .eq("user_id", userId)
        .neq("entry_type", "purchase")
        .order("created_at", { ascending: false })
        .limit(500),

      supabaseClient
        .from("wallet_funding_requests")
        .select(`
          id,
          amount,
          bank_name,
          transfer_reference,
          status,
          created_at
        `)
        .eq("user_id", userId)
        .in("status", ["pending", "rejected"])
        .order("created_at", { ascending: false })
        .limit(500)

    ]);

    if (serviceResult.error) throw serviceResult.error;
    if (ledgerResult.error) throw ledgerResult.error;
    if (fundingResult.error) throw fundingResult.error;

    const transactions = [];

    (serviceResult.data || []).forEach(function(item) {

      transactions.push({
        date: item.created_at,
        type: item.service_type || "Service",
        details:
          (item.network_snapshot || "") +
          (item.plan_name_snapshot
            ? " - " + item.plan_name_snapshot
            : "") +
          (item.customer_phone
            ? " - " + item.customer_phone
            : ""),
        amount: item.amount,
        status: item.status,
        reference: item.reference
      });

    });

    (ledgerResult.data || []).forEach(function(item) {

      transactions.push({
        date: item.created_at,
        type: item.entry_type || "Wallet",
        details: item.description || "Wallet transaction",
        amount: item.amount,
        status: item.status,
        reference: item.reference
      });

    });

    (fundingResult.data || []).forEach(function(item) {

      transactions.push({
        date: item.created_at,
        type: "Wallet Funding",
        details: item.bank_name || "Bank transfer",
        amount: item.amount,
        status: item.status,
        reference: item.transfer_reference
      });

    });

    transactions.sort(function(a, b) {
      return new Date(b.date) - new Date(a.date);
    });

    body.innerHTML = "";

    if (transactions.length === 0) {

      body.innerHTML = `
        <tr>
          <td colspan="6">You have no transactions yet.</td>
        </tr>
      `;

      if (message) {
        message.textContent = "No transaction history found.";
      }

      return;
    }

    transactions.forEach(function(item) {

      const row = document.createElement("tr");

      const values = [
        item.date
          ? new Date(item.date).toLocaleString("en-NG")
          : "-",

        item.type,

        item.details || "-",

        "₦" + Number(item.amount || 0).toLocaleString(
          "en-NG",
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }
        ),

        item.status || "Unknown",

        item.reference || "-"
      ];

      values.forEach(function(value) {

        const cell = document.createElement("td");
        cell.textContent = value;
        cell.style.padding = "10px";
        cell.style.borderBottom = "1px solid #ddd";

        row.appendChild(cell);

      });

      body.appendChild(row);

    });

    if (message) {
      message.textContent =
        transactions.length +
        " transaction record(s) found.";
      message.style.color = "#087B5B";
    }

    console.log("Customer transaction history loaded.");

  } catch (error) {

    console.error(
      "Customer transaction history error:",
      error
    );

    body.innerHTML = `
      <tr>
        <td colspan="6">
          Could not load transaction history.
        </td>
      </tr>
    `;

    if (message) {
      message.textContent =
        "Unable to load history. Please refresh and try again.";
      message.style.color = "#DC2626";
    }

  }

}


// =====================================
// CUSTOMER TRANSACTIONS
// RELIABLE VIEW ALL / SHOW LESS
// =====================================

function initializeCustomerTransactionToggle() {

  const body = document.getElementById(
    "customerTransactionsBody"
  );

  const button = document.getElementById(
    "customerViewAllTransactions"
  );

  if (!body || !button) return;

  let showingAll = false;

  function updateRows() {

    const rows = Array.from(
      body.querySelectorAll("tr")
    );

    rows.forEach(function(row, index) {

      if (showingAll || index < 5) {
        row.style.setProperty("display", "table-row", "important");
      } else {
        row.style.setProperty("display", "none", "important");
      }

    });

    button.textContent = showingAll
      ? "Show Less"
      : "View All";

    button.style.display =
      rows.length > 5 ? "inline-block" : "none";
  }

  button.addEventListener("click", function() {

    showingAll = !showingAll;
    updateRows();

  });

  const observer = new MutationObserver(function() {

    showingAll = false;
    updateRows();

  });

  observer.observe(body, {
    childList: true
  });

  updateRows();
}

// Wait until HTML is ready
if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializeCustomerTransactionToggle
  );

} else {

  initializeCustomerTransactionToggle();

}


// =====================================
// AL-ILYAS VTU OFFLINE NOTICE
// =====================================

window.addEventListener("load", function () {
  const offlineNotice = document.getElementById("offlineNotice");

  if (!offlineNotice) return;

  function updateOnlineStatus() {
    offlineNotice.style.display =
      navigator.onLine ? "none" : "block";
  }

  window.addEventListener("online", updateOnlineStatus);
  window.addEventListener("offline", updateOnlineStatus);

  updateOnlineStatus();
});

// =====================================
// CREATE CUSTOMER AND AGENT TRANSACTION PIN
// =====================================

async function createTransactionPin(role) {

  const isCustomer = role === "customer";

  const pinInput = document.getElementById(
    isCustomer ? "customerTransactionPin" : "agentTransactionPin"
  );

  const confirmInput = document.getElementById(
    isCustomer ? "customerConfirmTransactionPin" : "agentConfirmTransactionPin"
  );

  const button = document.getElementById(
    isCustomer
      ? "customerCreateTransactionPinButton"
      : "agentCreateTransactionPinButton"
  );

  const message = document.getElementById(
    isCustomer
      ? "customerTransactionPinMessage"
      : "agentTransactionPinMessage"
  );

  if (!pinInput || !confirmInput || !button || !message) return;

  const pin = pinInput.value.trim();
  const confirmPin = confirmInput.value.trim();

  message.style.color = "#DC2626";

  if (!/^[0-9]{4}$/.test(pin)) {
    message.textContent = "Please enter exactly 4 digits.";
    return;
  }

  if (pin !== confirmPin) {
    message.textContent = "Transaction PINs do not match.";
    return;
  }

  button.disabled = true;
  button.textContent = "Creating PIN...";

  try {

    const { data, error } = await supabaseClient.rpc(
      "set_transaction_pin",
      {
        p_pin: pin
      }
    );

    if (error) throw error;

    if (data && data.success === true) {

      message.style.color = "#087B5B";
      message.textContent =
        "Your Transaction PIN has been created successfully.";

      pinInput.value = "";
      confirmInput.value = "";

      button.textContent = "PIN Created";

      return;
    }

    throw new Error(
      data?.message || "Unable to create Transaction PIN."
    );
    
 } catch (error) {

  console.error("Transaction PIN creation error:", error);

  message.textContent =
    "Unable to create your Transaction PIN. Please try again.";

} finally {
    
    if (button.textContent !== "PIN Created") {
      button.disabled = false;
      button.textContent = "Create Transaction PIN";
    }

  }
}


// CUSTOMER PIN BUTTON
document
  .getElementById("customerCreateTransactionPinButton")
  ?.addEventListener("click", function () {
    createTransactionPin("customer");
  });


// AGENT PIN BUTTON
document
  .getElementById("agentCreateTransactionPinButton")
  ?.addEventListener("click", function () {
    createTransactionPin("agent");
  });

// =====================================
// LOAD CUSTOMER AND AGENT PIN STATUS
// =====================================

async function loadTransactionPinStatus(role) {

  const isCustomer = role === "customer";
  const prefix = isCustomer ? "customer" : "agent";

  const section = document.getElementById(
    prefix + "TransactionPinSection"
  );

  const message = document.getElementById(
    prefix + "TransactionPinMessage"
  );

  const createForm = document.getElementById(
    prefix + "CreatePinForm"
  );

  const changeForm = document.getElementById(
    prefix + "ChangePinForm"
  );

  const forgotForm = document.getElementById(
    prefix + "ForgotPinForm"
  );

  const button = document.getElementById(
    prefix + "CreateTransactionPinButton"
  );

  if (!section || !message || !createForm) return;

  // Hide existing PIN management forms until status is verified.
  createForm.style.display = "none";

  if (changeForm) {
    changeForm.style.display = "none";
  }

  if (forgotForm) {
    forgotForm.style.display = "none";
  }

  try {

    const { data, error } = await supabaseClient.rpc(
      "get_transaction_pin_status"
    );

    if (error) throw error;

    if (!data || data.success !== true) {
      throw new Error("Unable to verify PIN status.");
    }

    if (data.has_pin === true) {

      createForm.style.display = "none";

      if (changeForm) {
        changeForm.style.display = "block";
      }

      if (forgotForm) {
        forgotForm.style.display = "block";
      }

      message.style.color = "#087B5B";
      message.textContent =
        "Your Transaction PIN is Active.";

      if (button) {
        button.disabled = true;
      }

    } else {

      createForm.style.display = "block";

      if (changeForm) {
        changeForm.style.display = "none";
      }

      if (forgotForm) {
        forgotForm.style.display = "none";
      }

      message.style.color = "#DC2626";
      message.textContent =
        "Please create your Transaction PIN before making purchases.";

      if (button) {
        button.disabled = false;
      }

    }

  } catch (error) {

    console.error("PIN status error:", error);

    createForm.style.display = "none";

    if (changeForm) {
      changeForm.style.display = "none";
    }

    if (forgotForm) {
      forgotForm.style.display = "none";
    }

    message.style.color = "#DC2626";
    message.textContent =
      "Unable to check Transaction PIN status. Please refresh and try again.";

  }
}


// =====================================
// CHANGE CUSTOMER AND AGENT TRANSACTION PIN
// =====================================

async function changeTransactionPin(role) {

  const prefix = role === "customer" ? "customer" : "agent";

  const currentInput = document.getElementById(
    prefix + "CurrentTransactionPin"
  );

  const newInput = document.getElementById(
    prefix + "NewTransactionPin"
  );

  const confirmInput = document.getElementById(
    prefix + "ConfirmNewTransactionPin"
  );

  const button = document.getElementById(
    prefix + "ChangeTransactionPinButton"
  );

  const message = document.getElementById(
    prefix + "ChangePinMessage"
  );

  if (
    !currentInput ||
    !newInput ||
    !confirmInput ||
    !button ||
    !message
  ) return;

  const currentPin = currentInput.value.trim();
  const newPin = newInput.value.trim();
  const confirmPin = confirmInput.value.trim();

  message.style.color = "#DC2626";

  if (!/^[0-9]{4}$/.test(currentPin)) {
    message.textContent = "Please enter your current 4-digit PIN.";
    return;
  }

  if (!/^[0-9]{4}$/.test(newPin)) {
    message.textContent = "New PIN must contain exactly 4 digits.";
    return;
  }

  if (newPin !== confirmPin) {
    message.textContent = "New Transaction PINs do not match.";
    return;
  }

  if (currentPin === newPin) {
    message.textContent = "New PIN must be different from your current PIN.";
    return;
  }

  button.disabled = true;
  button.textContent = "Changing PIN...";

  try {

    const { data, error } = await supabaseClient.rpc(
      "change_transaction_pin",
      {
        p_current_pin: currentPin,
        p_new_pin: newPin
      }
    );

    if (error) throw error;

    if (data && data.success === true) {

      message.style.color = "#087B5B";
      message.textContent =
        "Your Transaction PIN has been changed successfully.";

      currentInput.value = "";
      newInput.value = "";
      confirmInput.value = "";

    } else {

      const status = data?.status;

      if (status === "pin_invalid") {
        throw new Error("Your current Transaction PIN is incorrect.");
      }

      if (status === "pin_locked") {
        throw new Error(
          "Too many incorrect attempts. Please try again after 15 minutes."
        );
      }

      if (status === "same_pin") {
        throw new Error(
          "New PIN must be different from your current PIN."
        );
      }

      if (status === "pin_not_set") {
        throw new Error("Please create a Transaction PIN first.");
      }

      throw new Error(
        data?.message || "Unable to change Transaction PIN."
      );
    }

  } catch (error) {

    console.error("Change Transaction PIN error:", error);

    message.style.color = "#DC2626";
    message.textContent =
      error.message || "Unable to change Transaction PIN. Please try again.";

  } finally {

    button.disabled = false;
    button.textContent = "Change Transaction PIN";

  }
}


// CUSTOMER CHANGE PIN BUTTON
document
  .getElementById("customerChangeTransactionPinButton")
  ?.addEventListener("click", function () {
    changeTransactionPin("customer");
  });


// AGENT CHANGE PIN BUTTON
document
  .getElementById("agentChangeTransactionPinButton")
  ?.addEventListener("click", function () {
    changeTransactionPin("agent");
  });

// =====================================
// FORGOT / RESET CUSTOMER AND AGENT PIN
// =====================================

async function forgotTransactionPin(role) {

  const prefix = role === "customer" ? "customer" : "agent";

  const passwordInput = document.getElementById(
    prefix + "ForgotPinPassword"
  );

  const newPinInput = document.getElementById(
    prefix + "ForgotNewPin"
  );

  const confirmInput = document.getElementById(
    prefix + "ForgotConfirmPin"
  );

  const button = document.getElementById(
    prefix + "ForgotTransactionPinButton"
  );

  const message = document.getElementById(
    prefix + "ForgotPinMessage"
  );

  if (
    !passwordInput ||
    !newPinInput ||
    !confirmInput ||
    !button ||
    !message
  ) return;

  const password = passwordInput.value;
  const newPin = newPinInput.value.trim();
  const confirmPin = confirmInput.value.trim();

  message.style.color = "#DC2626";

  if (!password) {
    message.textContent = "Please enter your login password.";
    return;
  }

  if (!/^[0-9]{4}$/.test(newPin)) {
    message.textContent = "New PIN must contain exactly 4 digits.";
    return;
  }

  if (newPin !== confirmPin) {
    message.textContent = "New Transaction PINs do not match.";
    return;
  }

  button.disabled = true;
  button.textContent = "Verifying account...";

  try {

    const { data, error } =
      await supabaseClient.functions.invoke(
        "reset-transaction-pin",
        {
          body: {
            password: password,
            new_pin: newPin
          }
        }
      );

    if (error) {
      console.error("PIN reset function error:", error);
      throw new Error(
        data?.error || "Unable to reset Transaction PIN. Please try again."
      );
    }

    if (!data || data.success !== true) {
      throw new Error(
        data?.error || "Unable to reset Transaction PIN."
      );
    }

    message.style.color = "#087B5B";
    message.textContent =
      "Your Transaction PIN has been reset successfully.";

    passwordInput.value = "";
    newPinInput.value = "";
    confirmInput.value = "";

    // Refresh PIN status after successful reset.
    await loadTransactionPinStatus(role);

  } catch (error) {

    console.error("Forgot Transaction PIN error:", error);

    message.style.color = "#DC2626";
    message.textContent =
      error.message || "Unable to reset Transaction PIN. Please try again.";

  } finally {

    button.disabled = false;
    button.textContent = "Reset Transaction PIN";

  }
}


// CUSTOMER FORGOT PIN BUTTON
document
  .getElementById("customerForgotTransactionPinButton")
  ?.addEventListener("click", function () {
    forgotTransactionPin("customer");
  });


// AGENT FORGOT PIN BUTTON
document
  .getElementById("agentForgotTransactionPinButton")
  ?.addEventListener("click", function () {
    forgotTransactionPin("agent");
  });

// =====================================
// SECURE TRANSACTION PIN INPUT
// =====================================

function requestTransactionPin(role) {

  return new Promise(function (resolve) {

    const overlay = document.createElement("div");

    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.75);
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    `;

    const panel = document.createElement("div");

    panel.style.cssText = `
      background: #071B3A;
      width: 100%;
      max-width: 380px;
      padding: 25px;
      border-radius: 14px;
      color: white;
      box-sizing: border-box;
    `;

    panel.innerHTML = `
      <h3 style="margin-top:0;color:white;">
        Confirm Transaction PIN
      </h3>

      <p style="color:#D1D5DB;">
        Enter your 4-digit Transaction PIN to continue.
      </p>

      <input
        type="password"
        id="secureTransactionPinInput"
        inputmode="numeric"
        maxlength="4"
        autocomplete="off"
        placeholder="Enter 4-digit PIN"
        style="
          width:100%;
          box-sizing:border-box;
          padding:14px;
          border-radius:8px;
          border:1px solid #10B981;
          font-size:20px;
          letter-spacing:8px;
          text-align:center;
          margin-bottom:15px;
        "
      >

      <p
        id="secureTransactionPinError"
        style="color:#FCA5A5;font-size:13px;"
      ></p>

      <button
        type="button"
        id="secureTransactionPinSubmit"
        style="
          width:100%;
          padding:13px;
          background:#10B981;
          color:white;
          border:0;
          border-radius:8px;
          font-weight:bold;
        "
      >
        Verify PIN
      </button>

      <button
        type="button"
        id="secureTransactionPinCancel"
        style="
          width:100%;
          padding:12px;
          margin-top:10px;
          background:#334155;
          color:white;
          border:0;
          border-radius:8px;
        "
      >
        Cancel
      </button>
    `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const input = panel.querySelector(
      "#secureTransactionPinInput"
    );

    const errorMessage = panel.querySelector(
      "#secureTransactionPinError"
    );

    const submitButton = panel.querySelector(
      "#secureTransactionPinSubmit"
    );

    let finished = false;

    function close(value) {
      if (finished) return;

      finished = true;
      overlay.remove();
      resolve(value);
    }

    submitButton.addEventListener("click", function () {

      const pin = input.value;

      if (!/^[0-9]{4}$/.test(pin)) {
        errorMessage.textContent =
          "Please enter exactly 4 digits.";
        return;
      }

      close(pin);
    });

    panel.querySelector(
      "#secureTransactionPinCancel"
    ).addEventListener("click", function () {
      close(null);
    });

    input.addEventListener("input", function () {
      input.value = input.value.replace(/[^0-9]/g, "").slice(0, 4);
      errorMessage.textContent = "";
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        submitButton.click();
      }

      if (event.key === "Escape") {
        close(null);
      }
    });

    input.focus();

  });
}
