package com.example.controller;

import com.example.entity.Booking;
import com.example.entity.DriverOption;
import com.example.service.BookingService;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Booking> getBooking(@PathVariable @Positive(message = "Booking id must be positive") long id) {
        Booking booking = bookingService.getBooking(id);
        return ResponseEntity.ok(booking);
    }

    @GetMapping
    public ResponseEntity<List<Booking>> getAllBookings() {
        List<Booking> bookings = bookingService.getAllBookings();
        return ResponseEntity.ok(bookings);
    }

    @PostMapping
    public ResponseEntity<Booking> createBooking(
            @RequestParam @Positive(message = "User id must be positive") long userId,
            @RequestParam @Positive(message = "Vehicle id must be positive") long vehicleId,
            @RequestParam
            @NotNull(message = "Booking date cannot be null")
            @FutureOrPresent(message = "Booking date cannot be in the past")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate bookingDate,
            @RequestParam
            @NotNull(message = "Return date cannot be null")
            @Future(message = "Return date must be in the future")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate timing,
            @RequestParam @NotNull(message = "Driver option cannot be null") DriverOption driverOption,
            @RequestParam(required = false) @Positive(message = "Driver id must be positive") Long driverId,
            @RequestParam @Positive(message = "Daily price must be greater than 0") int dailyPrice) {
        Booking booking = bookingService.createBooking(userId, vehicleId, bookingDate, timing, driverOption, driverId, dailyPrice);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(booking);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<Void> cancelBooking(@PathVariable @Positive(message = "Booking id must be positive") long id) {
        bookingService.cancelBooking(id);
        return ResponseEntity
                .noContent()
                .build();
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<Void> completeBooking(@PathVariable @Positive(message = "Booking id must be positive") long id) {
        bookingService.completeBooking(id);
        return ResponseEntity
                .noContent()
                .build();
    }
}
