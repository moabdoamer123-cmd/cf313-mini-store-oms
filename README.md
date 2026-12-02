# Mini Store & Order Management System

**Course:** Software Engineering (`CF313`) — Level 3  
**Project Type:** Integrated Software Engineering & Web Application Project  

---

## 1. Project Overview

Many small retail stores still track products, stock levels, and customer orders manually or through disconnected records, leading to stock mismatches, delayed order handling, and difficulty tracking order history.

The **Mini Store & Order Management System** is a centralized system designed to streamline product catalog browsing, real-time inventory tracking, order placement and cancellation, and order status management. Customers can browse products, check stock availability, place or cancel orders, and view their order history, while the store admin can manage products, update stock quantities, and process incoming orders.

---

## 2. Team Members

| No. | Student Name | Student ID | Department |
| :--- | :--- | :--- | :--- |
| 1 | *Mohamed Abdelhamid Mohamed Amer* | *24030144 * | *AI* |
| 2 | *Moatasem Mohamed Mostafa* | *24030055 * | *AI* |
| 3 | *Youssef Wael Atef * | *24030217 * | *AI* |

---

## 3. System Requirements

### Functional Requirements (FR)
* **FR1:** Allow customers and the store admin to register and log in to the system with role-based access.
* **FR2:** Allow customers to browse products, filter by category, and view stock availability.
* **FR3:** Allow customers to place orders with selected products and quantities.
* **FR4:** Automatically validate stock availability and update stock quantities upon order placement or cancellation.
* **FR5:** Allow customers to cancel eligible orders and view their order history and order status.
* **FR6:** Allow the store admin to add, update, and remove products and adjust stock levels.
* **FR7:** Allow the store admin to review incoming orders and update order statuses (`PENDING`, `CONFIRMED`, `SHIPPED`, `CANCELLED`).

### Non-Functional Requirements (NFR)
* **Performance:** Product catalog search and stock availability queries shall load within 2 seconds.
* **Security:** Only authenticated admins shall modify product records, stock levels, or order statuses; user data shall remain protected.
* **Availability:** The system shall remain available 24/7 with minimal downtime.
* **Usability:** The interface shall be intuitive and easy to navigate for both customers and store admins without prior training.

---

## 4. Software Engineering Deliverables

All analysis and design diagrams were created using **Draw.io (diagrams.net)** and are included in this repository:

1. **Project Proposal (`CF313_Project_Proposal.docx`):** Official project description, team details, and core system features.
2. **Context Diagram — Level 0 DFD (`diagrams/01-context-diagram.png`):** Defines the system boundary, external entities (`Customer`, `Store Admin`), and high-level data flows.
3. **Level 1 Data Flow Diagram (`diagrams/02-level1-dfd.png`):** Decomposes the system into 5 core processes (`1.0 Manage Login`, `2.0 Browse Products`, `3.0 Place & Cancel Order`, `4.0 Manage Inventory`, `5.0 Manage Orders`) and 3 internal data stores (`D1 Users`, `D2 Products`, `D3 Orders`).
4. **Use Case Diagram (`diagrams/03-use-case-diagram.png`):** Models actors, primary use cases, and UML relationships (`Association`, `<<include>>`, `<<extend>>`).
5. **Class Diagram (`diagrams/04-class-diagram.png`):** Models the static structure (`User`, `Customer`, `Admin`, `Product`, `Order`, `OrderItem`, and `<<enumeration>> OrderStatus`) with attributes, operations, relationships, and multiplicities.
6. **Editable Source File (`diagrams/mini-store-diagrams.drawio`):** Editable Draw.io source file containing all four diagrams.

---

## 5. Repository Structure

```text
├── README.md
├── CF313_Project_Proposal.docx
└── diagrams/
    ├── mini-store-diagrams.drawio
    ├── 01-context-diagram.png
    ├── 02-level1-dfd.png
    ├── 03-use-case-diagram.png
    └── 04-class-diagram.png
```
