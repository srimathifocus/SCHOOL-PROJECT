import { useEffect, useCallback, useRef } from "react";
import socketService from "../socket";

export interface RealTimeConfig {
  onBusRouteCreated?: (route: any) => void;
  onBusRouteUpdated?: (route: any) => void;
  onBusRouteDeleted?: (data: { id: string }) => void;
  onFeeStructureUpdated?: (structure: any) => void;
  onFeeStructureDeleted?: (data: { standardId: string }) => void;
  onPaymentCollected?: (data: { payment: any; studentId: string }) => void;
}

export const useRealTime = (config: RealTimeConfig) => {
  const configRef = useRef(config);
  configRef.current = config;

  const handleBusRouteCreated = useCallback((data: any) => {
    console.log("🚌 Bus route created:", data);
    configRef.current.onBusRouteCreated?.(data);
  }, []);

  const handleBusRouteUpdated = useCallback((data: any) => {
    console.log("🚌 Bus route updated:", data);
    configRef.current.onBusRouteUpdated?.(data);
  }, []);

  const handleBusRouteDeleted = useCallback((data: any) => {
    console.log("🚌 Bus route deleted:", data);
    configRef.current.onBusRouteDeleted?.(data);
  }, []);

  const handleFeeStructureUpdated = useCallback((data: any) => {
    console.log("💰 Fee structure updated:", data);
    configRef.current.onFeeStructureUpdated?.(data);
  }, []);

  const handleFeeStructureDeleted = useCallback((data: any) => {
    console.log("💰 Fee structure deleted:", data);
    configRef.current.onFeeStructureDeleted?.(data);
  }, []);

  const handlePaymentCollected = useCallback((data: any) => {
    console.log("💳 Payment collected:", data);
    configRef.current.onPaymentCollected?.(data);
  }, []);

  useEffect(() => {
    // Connect to Socket.IO server
    socketService.connect();

    // Register event listeners
    socketService.on("busRoute:created", handleBusRouteCreated);
    socketService.on("busRoute:updated", handleBusRouteUpdated);
    socketService.on("busRoute:deleted", handleBusRouteDeleted);
    socketService.on("feeStructure:updated", handleFeeStructureUpdated);
    socketService.on("feeStructure:deleted", handleFeeStructureDeleted);
    socketService.on("payment:collected", handlePaymentCollected);

    // Cleanup function
    return () => {
      socketService.off("busRoute:created", handleBusRouteCreated);
      socketService.off("busRoute:updated", handleBusRouteUpdated);
      socketService.off("busRoute:deleted", handleBusRouteDeleted);
      socketService.off("feeStructure:updated", handleFeeStructureUpdated);
      socketService.off("feeStructure:deleted", handleFeeStructureDeleted);
      socketService.off("payment:collected", handlePaymentCollected);
    };
  }, [
    handleBusRouteCreated,
    handleBusRouteUpdated,
    handleBusRouteDeleted,
    handleFeeStructureUpdated,
    handleFeeStructureDeleted,
    handlePaymentCollected,
  ]);

  return {
    isConnected: socketService.isConnected(),
    connect: () => socketService.connect(),
    disconnect: () => socketService.disconnect(),
  };
};

export default useRealTime;
