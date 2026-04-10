class NexusApp {
  constructor() {
    this.db = JSON.parse(localStorage.getItem("nexus_contacts_v3")) || [];
    this.currentFilter = "all";
    this.isDark = localStorage.getItem("nexus_theme") === "dark";
    this.init();
  }

  init() {
    this.applyTheme();
    this.events();
    this.render();
  }

  applyTheme() {
    $("html").attr("data-bs-theme", this.isDark ? "dark" : "light");
    $("#theme-icon").attr(
      "class",
      this.isDark ? "fas fa-sun text-warning" : "fas fa-moon",
    );
    localStorage.setItem("nexus_theme", this.isDark ? "dark" : "light");
  }

  events() {
    const self = this;

    // Theme Toggle
    $("#theme-toggle").click(() => {
      this.isDark = !this.isDark;
      this.applyTheme();
    });

    // Sidebar Toggle
    $("#menu-toggle, #close-sidebar").click(() =>
      $("#wrapper").toggleClass("toggled"),
    );

    // Profile Image Real-time Preview
    $("#imgUrl").on("input", function () {
      const url = $(this).val();
      const preview = $("#imagePreview");
      if (url) {
        preview.html(
          `<img src="${url}" class="avatar-preview" onerror="this.src='https://ui-avatars.com/api/?name=User'">`,
        );
      } else {
        preview.html('<i class="fas fa-user-circle fa-4x text-muted"></i>');
      }
    });

    // Form Submission
    $("#contactForm").submit(function (e) {
      e.preventDefault();
      self.saveContact();
    });

    // Filters
    $(".filter-btn").click(function (e) {
      e.preventDefault();
      $(".filter-btn").removeClass("active");
      $(this).addClass("active");
      self.currentFilter = $(this).data("filter");
      self.render();
    });

    // Search
    $("#searchInput").on("keyup", () => this.render());

    // Utilities
    $("#exportCsv").click(() => this.exportToCSV());
    $("#clearAll").click(() => {
      if (confirm("Warning: This will delete ALL contacts permanently!")) {
        this.db = [];
        this.sync();
      }
    });

    // Dynamic Actions (Favorite, Delete, Edit)
    $(document).on("click", ".fav-btn", (e) =>
      this.toggleFav($(e.currentTarget).data("id")),
    );
    $(document).on("click", ".delete-btn", (e) =>
      this.deleteContact($(e.currentTarget).data("id")),
    );
  }

  saveContact() {
    const id = $("#contactId").val();
    const contact = {
      id: id ? parseInt(id) : Date.now(),
      name: $("#name").val(),
      phone: $("#phone").val(),
      email: $("#email").val(),
      category: $("#category").val(),
      notes: $("#notes").val(),
      imgUrl: $("#imgUrl").val(),
      favorite: false,
      created: id
        ? this.db.find((c) => c.id == id).created
        : new Date().getTime(),
    };

    if (id) {
      const idx = this.db.findIndex((c) => c.id == id);
      contact.favorite = this.db[idx].favorite;
      this.db[idx] = contact;
    } else {
      this.db.unshift(contact);
    }

    this.sync();
    bootstrap.Modal.getInstance($("#contactModal")).hide();
    $("#contactForm")[0].reset();
    $("#imagePreview").html(
      '<i class="fas fa-user-circle fa-4x text-muted"></i>',
    );
  }

  toggleFav(id) {
    const c = this.db.find((x) => x.id == id);
    c.favorite = !c.favorite;
    this.sync();
  }

  deleteContact(id) {
    if (confirm("Delete this contact?")) {
      this.db = this.db.filter((x) => x.id != id);
      this.sync();
    }
  }

  sync() {
    localStorage.setItem("nexus_contacts_v3", JSON.stringify(this.db));
    this.render();
  }

  updateStats() {
    const statsRow = $("#statsRow").empty();
    const data = [
      {
        label: "Total",
        count: this.db.length,
        icon: "users",
        color: "primary",
      },
      {
        label: "Favorites",
        count: this.db.filter((c) => c.favorite).length,
        icon: "heart",
        color: "danger",
      },
      {
        label: "New This Week",
        count: this.db.filter((c) => Date.now() - c.created < 604800000).length,
        icon: "star",
        color: "warning",
      },
    ];

    data.forEach((s) => {
      statsRow.append(`
                <div class="col-md-4">
                    <div class="card border-0 shadow-sm p-3 d-flex flex-row align-items-center bg-white dark-bg-card">
                        <div class="p-3 bg-${s.color} bg-opacity-10 text-${s.color} rounded-circle me-3">
                            <i class="fas fa-${s.icon}"></i>
                        </div>
                        <div>
                            <small class="text-muted d-block">${s.label}</small>
                            <h4 class="mb-0 fw-bold">${s.count}</h4>
                        </div>
                    </div>
                </div>
            `);
    });
  }

  exportToCSV() {
    let csv = "Name,Phone,Email,Category,Notes\n";
    this.db.forEach(
      (c) =>
        (csv += `"${c.name}","${c.phone}","${c.email}","${c.category}","${c.notes}"\n`),
    );
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexus_contacts_backup.csv";
    a.click();
  }

  render() {
    const search = $("#searchInput").val().toLowerCase();
    const grid = $("#contactGrid").empty();
    this.updateStats();

    let filtered = this.db.filter((c) => {
      const match =
        c.name.toLowerCase().includes(search) ||
        c.email.toLowerCase().includes(search);
      if (this.currentFilter === "all") return match;
      if (this.currentFilter === "favorite") return match && c.favorite;
      if (this.currentFilter === "recent")
        return match && Date.now() - c.created < 86400000;
      return match && c.category === this.currentFilter;
    });

    if (filtered.length === 0) {
      grid.append(
        '<div class="col-12 text-center py-5 text-muted"><h4>No contacts found matching your criteria</h4></div>',
      );
      return;
    }

    filtered.forEach((c) => {
      const avatarHtml = c.imgUrl
        ? `<img src="${c.imgUrl}" class="avatar-card" onerror="this.src='https://ui-avatars.com/api/?name=${c.name}'">`
        : `<div class="avatar-card">${c.name[0]}</div>`;

      grid.append(`
                <div class="col-xl-4 col-md-6">
                    <div class="card contact-card shadow-sm p-3 h-100">
                        <div class="d-flex justify-content-between mb-3">
                            <div class="d-flex align-items-center">
                                ${avatarHtml}
                                <div class="ms-3">
                                    <h6 class="mb-0 fw-bold">${c.name}</h6>
                                    <span class="badge badge-${c.category} small" style="font-size: 0.65rem">${c.category}</span>
                                </div>
                            </div>
                            <div class="d-flex gap-1">
                                <button class="btn btn-link text-warning p-0 fav-btn" data-id="${c.id}">
                                    <i class="${c.favorite ? "fas" : "far"} fa-heart"></i>
                                </button>
                                <div class="dropdown">
                                    <button class="btn btn-link text-muted p-0" data-bs-toggle="dropdown"><i class="fas fa-ellipsis-v"></i></button>
                                    <ul class="dropdown-menu shadow border-0">
                                        <li><a class="dropdown-item" href="#" onclick="app.edit(${c.id})"><i class="fas fa-edit me-2"></i>Edit</a></li>
                                        <li><a class="dropdown-item text-danger delete-btn" data-id="${c.id}" href="#"><i class="fas fa-trash me-2"></i>Delete</a></li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                        <p class="small text-muted mb-3 text-truncate-2">${c.notes || "No description provided"}</p>
                        <div class="d-flex gap-2">
                            <a href="tel:${c.phone}" class="btn btn-light btn-sm w-100 py-2 rounded-pill fw-bold"><i class="fas fa-phone me-1"></i> Call</a>
                            <a href="mailto:${c.email}" class="btn btn-light btn-sm w-100 py-2 rounded-pill fw-bold"><i class="fas fa-envelope me-1"></i> Mail</a>
                        </div>
                    </div>
                </div>
            `);
    });
  }

  edit(id) {
    const c = this.db.find((x) => x.id == id);
    $("#contactId").val(c.id);
    $("#name").val(c.name);
    $("#phone").val(c.phone);
    $("#email").val(c.email);
    $("#category").val(c.category);
    $("#notes").val(c.notes);
    $("#imgUrl").val(c.imgUrl).trigger("input");
    new bootstrap.Modal("#contactModal").show();
  }
}

const app = new NexusApp();
