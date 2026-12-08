// Native CUDA admission: one explicitly visible device, approved minimum
// memory available before starting llama.cpp. Not a hard VRAM partition.
#include <cuda_runtime.h>
#include <charconv>
#include <cstddef>
#include <cstring>
#include <iostream>
int main(int argc,char** argv) {
    if(argc!=2) return 2;
    unsigned long long mib=0;
    const char* last=argv[1]+std::strlen(argv[1]);
    auto [end,ec]=std::from_chars(argv[1],last,mib);
    if(ec!=std::errc{} || end!=last || mib<512 || mib>131072) return 2;
    int count=0;
    if(cudaGetDeviceCount(&count)!=cudaSuccess || count!=1 || cudaSetDevice(0)!=cudaSuccess) return 3;
    cudaDeviceProp props{};
    if(cudaGetDeviceProperties(&props,0)!=cudaSuccess || props.major<7) return 3;
    size_t free_bytes=0,total_bytes=0;
    if(cudaMemGetInfo(&free_bytes,&total_bytes)!=cudaSuccess) return 3;
    auto required=mib*1024ULL*1024ULL;
    if(required+256ULL*1024*1024>free_bytes || required>total_bytes) {
        std::cerr<<"Approved GPU capacity unavailable\n";
        return 4;
    }
    return 0;
}
