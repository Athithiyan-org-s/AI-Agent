package main

import (
	"context"
	"errors"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	address := os.Getenv("THINKFRAME_GATEWAY_LISTEN")
	if address == "" {
		address = "127.0.0.1:8080"
	}
	if !localAddress(address) {
		log.Fatal("gateway listen address must be loopback")
	}
	g, err := newGateway(os.Getenv("THINKFRAME_GATEWAY_UPSTREAM"), 16, 10*time.Second)
	if err != nil {
		log.Fatal(err)
	}
	g.allowWrites = os.Getenv("THINKFRAME_GATEWAY_WRITES_ENABLED") == "true"
	g.allowStreams = os.Getenv("THINKFRAME_GATEWAY_STREAMS_ENABLED") == "true"
	listener, err := net.Listen("tcp", address)
	if err != nil {
		log.Fatal("gateway listener unavailable")
	}
	server := &http.Server{
		Handler: g, ReadHeaderTimeout: 3 * time.Second,
		ReadTimeout: 5 * time.Second, WriteTimeout: 45 * time.Second,
		IdleTimeout: 30 * time.Second, MaxHeaderBytes: 16 * 1024,
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	finished := make(chan struct{})
	go func() {
		defer close(finished)
		<-ctx.Done()
		shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if server.Shutdown(shutdown) != nil {
			_ = server.Close()
		}
	}()
	log.Print("local bounded gateway started")
	if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Print("gateway server stopped unexpectedly")
		stop()
		<-finished
		os.Exit(1)
	}
	stop()
	<-finished
}
