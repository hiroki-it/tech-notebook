---
title: 【IT技術の知見】NAT Gateway
description: NAT Gatewayの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# NAT Gateway

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### AWS NAT Gateway とは

SNAT 処理 (SNAT 処理のみで、DNAT 処理は持たない) を実行し、受信したリクエストの送信元 IP アドレスをプライベート IP アドレス (Amazon VPC 内の IP アドレス) に変換する。

<br>

## 02. 仕組み

### AWS リソースの連携例

プライベートサブネットの Amazon EC2 は、NAT Gateway と Internet Gateway を経由して Amazon S3 のパブリックエンドポイントに接続する。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
        n2("AWS NAT Gateway")
    end
    n3("AWS Internet Gateway")
    n4("Amazon S3")

    n1 <-->|プライベートサブネットから通信する| n2
    n2 <-->|通信を転送する| n3
    n3 <-->|パブリックエンドポイントに接続する| n4
```

### SNAT 処理

AWS NAT Gateway の SNAT 処理では、プライベートサブネットからリクエストを受信し、その送信元 IP アドレスをプライベート IP アドレスに変換する。

パブリック NAT Gateway では、Internet Gateway を使用して、このプライベート IP アドレスをパブリック IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

![internet-gateway_nat-gateway_snat](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway_snat.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)

<br>

## 03. セットアップ

### Terraformによる構築

AWS が公開する VPC モジュールを使用し、NAT Gateway とパブリックサブネット、プライベートサブネットを作成する。

```terraform
module "vpc" {
  source  = "aws-ia/vpc/aws"
  version = "4.9.0"

  name       = "foo-vpc"
  cidr_block = "10.0.0.0/16"
  az_count   = 2

  subnets = {
    public = {
      netmask                   = 24
      nat_gateway_configuration = "single_az"
    }
    private = {
      netmask                 = 24
      connect_to_public_natgw = true
    }
  }
}
```

> - [aws-ia/vpc/aws (4.9.0) - Terraform Registry](https://registry.terraform.io/modules/aws-ia/vpc/aws/4.9.0)

<br>

## 04. NAT Gateway の種類

### パブリック NAT Gateway

パブリックサブネットに配置する。

Internet Gateway を使用して、NAT Gateway のプライベート IP アドレスをパブリック IP アドレスに変換する。

`1` 個のパブリック IP に対して、複数のプライベート IP を紐付けられる。

このときのパブリック IP は、Elastic IP である。

つまり、Amazon VPC 内の複数のインスタンスからのリクエストを、`1` 個のパブリック IP アドレスで送信する。

そのため、送信元はこのパブリック IP アドレスになる。

Transit Gateway や Virtual Private Gateway を経由して、他の VPC やオンプレミスにも接続できる。この場合、送信元はプライベート IP アドレスになる。

![internet-gateway_nat-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway.png)

> - [NAT gateways - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html#nat-gateway-basics)
> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)
> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

### プライベート NAT Gateway

Elastic IP アドレスを紐付けず、プライベート IP アドレスを使用して通信する。

Transit Gateway や Virtual Private Gateway を経由して、他の VPC やオンプレミスに接続できる。

Internet Gateway を経由したインターネットへの通信はできない。

> - [NAT gateways - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html)

<br>

## 05. NAT インスタンス

### NAT Amazon EC2 インスタンスとは

専用の AMI から作成した EC2 で、NAT 処理 (SNAT 処理のみで、DNAT 処理は持たない) を持つ。

> - [Compare NAT gateways and NAT instances - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-comparison.html)
> - [AWS VPCのNATインスタンスとNATゲートウェイ](<https://zenn.dev/yoshinori_satoh/articles/aws-nat-pattern#nat%E3%82%A4%E3%83%B3%E3%82%B9%E3%82%BF%E3%83%B3%E3%82%B9(ec2)>)

<br>

