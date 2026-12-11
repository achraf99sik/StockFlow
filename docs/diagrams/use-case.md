```mermaid

flowchart TB
    Owner["Business Owner"]
    Admin["Administrator"]
    Manager["Warehouse Manager"]
    Operator["Warehouse Operator"]
    Viewer["Viewer"]

    subgraph StockFlow["StockFlow Inventory Management System"]
        direction TB

        subgraph Organization["Organization Management"]
            UC1(["Create organization"])
            UC2(["Configure organization"])
            UC3(["Switch organization"])
            UC4(["Manage organization members"])
        end

        subgraph Security["Authentication & Authorization"]
            UC5(["Register"])
            UC6(["Log in"])
            UC7(["Log out"])
            UC8(["Manage roles and permissions"])
            UC9(["Accept invitation"])
        end

        subgraph Catalog["Product & Warehouse Management"]
            UC10(["Manage products"])
            UC11(["Manage categories"])
            UC12(["Manage barcodes"])
            UC13(["Manage warehouses"])
            UC14(["Search products"])
        end

        subgraph Inventory["Stock Management"]
            UC15(["Record stock receipt"])
            UC16(["Record stock issue"])
            UC17(["Transfer stock"])
            UC18(["Adjust stock"])
            UC19(["View stock balances"])
            UC20(["View movement history"])
            UC21(["Reverse stock movement"])
        end

        subgraph Counting["Inventory Counting"]
            UC22(["Start inventory count"])
            UC23(["Record physical quantities"])
            UC24(["Review count differences"])
            UC25(["Approve inventory adjustments"])
            UC26(["View previous counts"])
        end

        subgraph Offline["Offline Synchronization"]
            UC27(["Access cached data"])
            UC28(["Record offline operations"])
            UC29(["Synchronize pending operations"])
            UC30(["Inspect synchronization status"])
            UC31(["Resolve synchronization conflicts"])
            UC32(["Retry failed operations"])
        end

        subgraph Reporting["Dashboard & Audit"]
            UC33(["View dashboard"])
            UC34(["View inventory reports"])
            UC35(["Export reports"])
            UC36(["View audit history"])
        end
    end

    Owner --> UC1
    Owner --> UC2
    Owner --> UC3
    Owner --> UC4
    Owner --> UC33
    Owner --> UC34

    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC8
    Admin --> UC10
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
    Admin --> UC36

    Manager --> UC3
    Manager --> UC10
    Manager --> UC11
    Manager --> UC13
    Manager --> UC14
    Manager --> UC15
    Manager --> UC16
    Manager --> UC17
    Manager --> UC18
    Manager --> UC19
    Manager --> UC20
    Manager --> UC21
    Manager --> UC22
    Manager --> UC24
    Manager --> UC25
    Manager --> UC26
    Manager --> UC30
    Manager --> UC31
    Manager --> UC32
    Manager --> UC33
    Manager --> UC34
    Manager --> UC35
    Manager --> UC36

    Operator --> UC3
    Operator --> UC14
    Operator --> UC15
    Operator --> UC16
    Operator --> UC17
    Operator --> UC19
    Operator --> UC20
    Operator --> UC23
    Operator --> UC27
    Operator --> UC28
    Operator --> UC29
    Operator --> UC30
    Operator --> UC32

    Viewer --> UC3
    Viewer --> UC14
    Viewer --> UC19
    Viewer --> UC20
    Viewer --> UC26
    Viewer --> UC33
    Viewer --> UC34

    Owner --> UC5
    Admin --> UC6
    Manager --> UC6
    Operator --> UC6
    Viewer --> UC6

    Admin --> UC7
    Manager --> UC7
    Operator --> UC7
    Viewer --> UC7
    Owner --> UC7

    UC4 -.-> UC9
    UC15 -.-> UC29
    UC16 -.-> UC29
    UC17 -.-> UC29
    UC18 -.-> UC29
    UC23 -.-> UC29
    UC28 -.-> UC30
    UC31 -.-> UC32

```