package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Objects;

@Entity
@Table(name = "drivers")
public class Driver {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private long id;

    @NotBlank(message = "Name can not be empty")
    @Size(max = 20, message = "Name must be up to 20 characters")
    @Column(name = "name", nullable = false, length = 20)
    private String name;

    @NotBlank(message = "Contact number can not be empty")
    @Size(max = 12, message = "Contact must be up to 12 characters")
    @Column(name = "contact_number", nullable = false, length = 12)
    private String contactNumber;

    @Min(value = 18, message = "Driver age must be at least 18")
    @Column(name = "age", nullable = false)
    private int age;

    @NotBlank(message = "Driver license number cannot be empty")
    @Size(max = 30, message = "Driver license number must be up to 30 characters")
    @Column(name = "driving_license", nullable = false, length = 30)
    private String driverLicenseNumber;

    @NotBlank(message = "Residence cannot be empty")
    @Size(max = 50, message = "Residence must be up to 50 characters")
    @Column(name = "residence", nullable = false, length = 50)
    private String residence;

    @ManyToOne
    @JoinColumn(name = "vehicle_id")
    private Vehicle vehicle;

    @ManyToOne
    @JoinColumn(name = "employee_id")
    @JsonIgnore
    private Employees employees;


    public Driver() {

    }

    public Driver(String name, String contactNumber, int age, String residence, String driverLicenseNumber) {
        this.name = name;
        this.contactNumber = contactNumber;
        this.age = age;
        this.residence = residence;
        this.driverLicenseNumber = driverLicenseNumber;
    }

    public Driver(String name, String contactNumber, String driverLicenseNumber) {
        this.name = name;
        this.contactNumber = contactNumber;
        this.driverLicenseNumber = driverLicenseNumber;
    }

    public long getId() {
        return id;
    }

    public void setId(long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getContactNumber() {
        return contactNumber;
    }

    public void setContactNumber(String contactNumber) {
        this.contactNumber = contactNumber;
    }

    public int getAge() {
        return age;
    }

    public void setAge(int age) {
        this.age = age;
    }

    public String getDriverLicenseNumber() {
        return driverLicenseNumber;
    }

    public void setDriverLicenseNumber(String driverLicenseNumber) {
        this.driverLicenseNumber = driverLicenseNumber;
    }

    public String getResidence() {
        return residence;
    }

    public Employees getEmployees() {
        return employees;
    }

    public void setEmployees(Employees employees) {
        this.employees = employees;
    }

    public Vehicle getVehicle() {
        return vehicle;
    }

    public void setVehicle(Vehicle vehicle) {
        this.vehicle = vehicle;
    }

    public void setResidence(String residence) {
        this.residence = residence;
    }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof Driver driver)) return false;
        return Objects.equals(driverLicenseNumber, driver.driverLicenseNumber);
    }

    @Override
    public int hashCode() {
        return Objects.hash(driverLicenseNumber);
    }

    @Override
    public String toString() {
        return "Driver{" +
                "id=" + id +
                ", name='" + name + '\'' +
                ", contactNumber='" + contactNumber + '\'' +
                ", age=" + age +
                ", driverLicenseNumber='" + driverLicenseNumber + '\'' +
                ", residence='" + residence +
                '}';
    }
}
